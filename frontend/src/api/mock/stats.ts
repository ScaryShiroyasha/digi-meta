/**
 * Cálculo de las métricas del dashboard (PLAN.md §7) sobre los datos de prueba.
 *
 * Esto es lo que en la Fase 5 hará Django con values() + annotate(Count(...)).
 * Sirve como especificación ejecutable: cada función devuelve exactamente la
 * forma que debería responder el endpoint, y sus tests (stats.test.ts) son
 * los mismos casos que vas a querer probar en el backend.
 */
import { sortByRelease } from '@/lib/editions'
import type {
  Archetype,
  ArchetypeStats,
  ColorBucket,
  ColorStats,
  Edition,
  EditionPoint,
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
      (!filters.edition || t.edition.slug === filters.edition) &&
      (!filters.event_type || t.event_type === filters.event_type) &&
      (!filters.store || t.store.id === filters.store) &&
      (!filters.date_from || t.date >= filters.date_from) &&
      (!filters.date_to || t.date <= filters.date_to),
  )
}

export function toListItem(t: MockTournament): TournamentListItem {
  const { id, store, country, date, edition, event_type, participants, top_size, top4 } = t
  return { id, store, country, date, edition, event_type, participants, top_size, top4 }
}

const ratio = (part: number, total: number) => (total === 0 ? 0 : part / total)

/** /api/stats/meta/ — presencia en top, victorias y conversión por arquetipo. */
export function computeMetaStats(tournaments: MockTournament[]): MetaStats {
  const byArchetype = new Map<
    number,
    { archetype: Archetype; appearances: number; wins: number; best_finish: number }
  >()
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
        best_finish: p.position,
      }
      row.appearances += 1
      if (isWin) row.wins += 1
      row.best_finish = Math.min(row.best_finish, p.position)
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
 * /api/stats/trend/ — presencia de cada arquetipo en cada edición.
 * Recibe torneos SIN filtrar por edición (el punto es comparar ediciones).
 * `editions` son las ediciones a incluir: aparecen todas, aunque no tengan torneos.
 */
export function computeTrendStats(tournaments: MockTournament[], editions: Edition[]): TrendStats {
  const ordered = sortByRelease(editions)
  const slotsPerEdition = new Map<number, number>()
  const counts = new Map<number, { archetype: Archetype; byEdition: Map<number, number>; total: number }>()

  for (const t of tournaments) {
    slotsPerEdition.set(t.edition.id, (slotsPerEdition.get(t.edition.id) ?? 0) + t.placements.length)
    for (const p of t.placements) {
      if (!p.archetype) continue
      const entry = counts.get(p.archetype.id) ?? {
        archetype: p.archetype,
        byEdition: new Map<number, number>(),
        total: 0,
      }
      entry.byEdition.set(t.edition.id, (entry.byEdition.get(t.edition.id) ?? 0) + 1)
      entry.total += 1
      counts.set(p.archetype.id, entry)
    }
  }

  const series = [...counts.values()]
    .sort((a, b) => b.total - a.total || a.archetype.name.localeCompare(b.archetype.name))
    .map(({ archetype, byEdition }) => ({
      archetype,
      points: ordered.map((edition): EditionPoint => {
        const appearances = byEdition.get(edition.id) ?? 0
        return {
          edition: edition.slug,
          appearances,
          presence: ratio(appearances, slotsPerEdition.get(edition.id) ?? 0),
        }
      }),
    }))

  return { editions: ordered, series }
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

/**
 * /api/archetypes/{slug}/stats/ — la ficha de un arquetipo.
 * `tournaments` ya viene filtrado (edición incluida); `byEdition` es la
 * serie por edición, que se calcula aparte sin filtrar por edición.
 */
export function computeArchetypeStats(
  tournaments: MockTournament[],
  archetype: Archetype,
  byEdition: EditionPoint[],
  recentLimit = 8,
): ArchetypeStats {
  const meta = computeMetaStats(tournaments)
  const row = meta.rows.find((r) => r.archetype.id === archetype.id)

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
    by_edition: byEdition,
    // Los torneos ya vienen ordenados del más reciente al más antiguo.
    recent: results.slice(0, recentLimit),
  }
}
