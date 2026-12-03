/**
 * Cálculo de las métricas del dashboard (PLAN.md §7) sobre los datos de prueba.
 *
 * Esto es lo que en la Fase 5 hará Django con values() + annotate(Count(...)).
 * Sirve como especificación ejecutable: cada función devuelve exactamente la
 * forma que debería responder el endpoint, y sus tests (stats.test.ts) son
 * los mismos casos que vas a querer probar en el backend.
 */
import { monthOf, monthsBetween } from '@/lib/dates'
import type {
  Archetype,
  ArchetypeStats,
  ColorBucket,
  ColorStats,
  FinishBucket,
  MetaStats,
  StatsFilters,
  TournamentListItem,
  TrendStats,
} from '../types'
import type { MockTournament } from './generate'

/** El equivalente al queryset público: sólo aprobados y con los filtros aplicados. */
export function applyStatsFilters(tournaments: MockTournament[], filters: StatsFilters) {
  return tournaments.filter(
    (t) =>
      t.status === 'approved' &&
      (!filters.format || t.format === filters.format) &&
      (!filters.store || t.store.id === filters.store) &&
      (!filters.date_from || t.date >= filters.date_from) &&
      (!filters.date_to || t.date <= filters.date_to),
  )
}

export function toListItem(t: MockTournament): TournamentListItem {
  const { id, store, date, format, participants, top_size, winner } = t
  return { id, store, date, format, participants, top_size, winner }
}

const ratio = (part: number, total: number) => (total === 0 ? 0 : part / total)

/** /api/stats/meta/ — presencia en top, victorias y conversión por arquetipo. */
export function computeMetaStats(tournaments: MockTournament[]): MetaStats {
  const byArchetype = new Map<number, { archetype: Archetype; appearances: number; wins: number }>()
  let totalSlots = 0
  const rogue = { appearances: 0, wins: 0 }

  for (const t of tournaments) {
    for (const p of t.placements) {
      totalSlots += 1
      const isWin = p.position === 1
      if (!p.archetype) {
        rogue.appearances += 1
        if (isWin) rogue.wins += 1
        continue
      }
      const row = byArchetype.get(p.archetype.id) ?? {
        archetype: p.archetype,
        appearances: 0,
        wins: 0,
      }
      row.appearances += 1
      if (isWin) row.wins += 1
      byArchetype.set(p.archetype.id, row)
    }
  }

  const rows = [...byArchetype.values()]
    .map((row) => ({
      ...row,
      presence: ratio(row.appearances, totalSlots),
      conversion: ratio(row.wins, row.appearances),
    }))
    // Orden: más presencia primero; empate → más victorias; empate → nombre.
    .sort(
      (a, b) =>
        b.appearances - a.appearances ||
        b.wins - a.wins ||
        a.archetype.name.localeCompare(b.archetype.name),
    )

  return {
    tournaments: tournaments.length,
    total_slots: totalSlots,
    rows,
    rogue: { ...rogue, presence: ratio(rogue.appearances, totalSlots) },
  }
}

/**
 * /api/stats/trend/ — presencia mensual de los arquetipos más presentes.
 * `limit` controla cuántos arquetipos devuelve (el resto no se grafica).
 */
export function computeTrendStats(
  tournaments: MockTournament[],
  { limit = 6, from, to }: { limit?: number; from?: string; to?: string } = {},
): TrendStats {
  if (tournaments.length === 0) return { months: [], series: [] }
  const dates = tournaments.map((t) => t.date).sort()
  const months = monthsBetween(from ?? dates[0], to ?? dates[dates.length - 1])

  const slotsPerMonth = new Map<string, number>()
  const countPerMonth = new Map<number, Map<string, number>>()
  for (const t of tournaments) {
    const month = monthOf(t.date)
    slotsPerMonth.set(month, (slotsPerMonth.get(month) ?? 0) + t.placements.length)
    for (const p of t.placements) {
      if (!p.archetype) continue
      const counts = countPerMonth.get(p.archetype.id) ?? new Map<string, number>()
      counts.set(month, (counts.get(month) ?? 0) + 1)
      countPerMonth.set(p.archetype.id, counts)
    }
  }

  const top = computeMetaStats(tournaments).rows.slice(0, limit)
  return {
    months,
    series: top.map(({ archetype }) => ({
      archetype,
      points: months.map((month) => {
        const appearances = countPerMonth.get(archetype.id)?.get(month) ?? 0
        return { month, appearances, presence: ratio(appearances, slotsPerMonth.get(month) ?? 0) }
      }),
    })),
  }
}

/**
 * /api/stats/colors/ — presencia por color.
 * Mono y Dual suman a cada uno de sus colores; 3 o más van a "Multicolor"
 * (regla de docs/modelo-datos.md). Los rogue no tienen colores y se informan aparte.
 */
export function computeColorStats(tournaments: MockTournament[]): ColorStats {
  const order: ColorBucket[] = [
    'Red',
    'Blue',
    'Yellow',
    'Green',
    'Black',
    'Purple',
    'White',
    'Multicolor',
  ]
  const counts = new Map<ColorBucket, number>(order.map((c) => [c, 0]))
  let totalSlots = 0
  let rogueSlots = 0

  for (const t of tournaments) {
    for (const p of t.placements) {
      totalSlots += 1
      if (!p.archetype) {
        rogueSlots += 1
        continue
      }
      const buckets: ColorBucket[] =
        p.archetype.colors.length >= 3 ? ['Multicolor'] : p.archetype.colors
      for (const bucket of buckets) counts.set(bucket, (counts.get(bucket) ?? 0) + 1)
    }
  }

  return {
    total_slots: totalSlots,
    rogue_slots: rogueSlots,
    rows: order.map((color) => ({
      color,
      appearances: counts.get(color) ?? 0,
      presence: ratio(counts.get(color) ?? 0, totalSlots),
    })),
  }
}

function finishBucket(position: number): FinishBucket {
  if (position === 1) return '1°'
  if (position === 2) return '2°'
  if (position <= 4) return '3°–4°'
  if (position <= 8) return '5°–8°'
  return '9°–16°'
}

/** /api/archetypes/{slug}/stats/ — la ficha de un arquetipo. */
export function computeArchetypeStats(
  tournaments: MockTournament[],
  archetype: Archetype,
  { from, to, recentLimit = 8 }: { from?: string; to?: string; recentLimit?: number } = {},
): ArchetypeStats {
  const meta = computeMetaStats(tournaments)
  const row = meta.rows.find((r) => r.archetype.id === archetype.id)
  const trend = computeTrendStats(tournaments, { limit: Number.MAX_SAFE_INTEGER, from, to })
  const series = trend.series.find((s) => s.archetype.id === archetype.id)

  const buckets: FinishBucket[] = ['1°', '2°', '3°–4°', '5°–8°', '9°–16°']
  const finishCounts = new Map<FinishBucket, number>(buckets.map((b) => [b, 0]))
  const results: ArchetypeStats['recent'] = []
  let best: number | null = null

  for (const t of tournaments) {
    for (const p of t.placements) {
      if (p.archetype?.id !== archetype.id) continue
      const bucket = finishBucket(p.position)
      finishCounts.set(bucket, (finishCounts.get(bucket) ?? 0) + 1)
      best = best === null ? p.position : Math.min(best, p.position)
      results.push({
        tournament: toListItem(t),
        position: p.position,
        player_name: p.player_name,
        decklist_url: p.decklist_url,
      })
    }
  }

  return {
    archetype,
    appearances: row?.appearances ?? 0,
    wins: row?.wins ?? 0,
    presence: row?.presence ?? 0,
    conversion: row?.conversion ?? 0,
    best_finish: best,
    finishes: buckets.map((bucket) => ({ bucket, count: finishCounts.get(bucket) ?? 0 })),
    monthly:
      series?.points ??
      trend.months.map((month) => ({ month, appearances: 0, presence: 0 })),
    // Los torneos ya vienen ordenados del más reciente al más antiguo.
    recent: results.slice(0, recentLimit),
  }
}
