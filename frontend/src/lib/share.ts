/**
 * Datos para la torta de participación: qué parte de los puestos de top
 * ocupó cada mazo. Los trozos siempre suman 100 % de los puestos.
 *
 * Una torta con 20 trozos no se lee, así que los mazos chicos se juntan
 * en "Otros". Los decks rogue van en su propio trozo.
 */
import type { Archetype, DeckRef, MetaRow, MetaStats, Placement } from '@/api/types'

/** Máximo de arquetipos con trozo propio. */
export const MAX_SLICES = 10
/** Bajo esta participación, un arquetipo va a "Otros". */
export const MIN_SLICE_SHARE = 0.02

export type SliceKind = 'archetype' | 'rogue' | 'other'

export interface ShareSlice {
  /** Único dentro de la torta ("a-12", "rogue", "otros"...). */
  key: string
  kind: SliceKind
  label: string
  /** Puestos de top que suma el trozo. */
  value: number
  /** value ÷ total de puestos (0 a 1). */
  share: number
  /** El mazo que identifica al trozo (para su imagen o sus colores). null en "Otros". */
  deck: DeckRef | null
}

export interface MetaSlice extends ShareSlice {
  /** La fila del meta, en trozos de un arquetipo. */
  row?: MetaRow
  /** Los arquetipos agrupados, en el trozo "Otros". */
  members?: MetaRow[]
  /** Victorias del trozo (en rogue y Otros, la suma). */
  wins: number
}

export function buildMetaSlices(
  meta: MetaStats,
  { maxSlices = MAX_SLICES, minShare = MIN_SLICE_SHARE } = {},
): MetaSlice[] {
  const total = meta.total_slots
  if (total === 0) return []
  const ranked = [...meta.rows].sort((a, b) => b.appearances - a.appearances)
  const own = ranked.filter((row, i) => i < maxSlices && row.presence >= minShare)
  const rest = ranked.filter((row) => !own.includes(row))

  const slices: MetaSlice[] = own.map((row) => ({
    key: `a-${row.archetype.id}`,
    kind: 'archetype',
    label: row.archetype.name,
    value: row.appearances,
    share: row.appearances / total,
    deck: { archetype: row.archetype, rogue_name: '' },
    row,
    wins: row.wins,
  }))

  if (meta.rogue.appearances > 0) {
    slices.push({
      key: 'rogue',
      kind: 'rogue',
      label: 'Decks rogue',
      value: meta.rogue.appearances,
      share: meta.rogue.appearances / total,
      deck: { archetype: null, rogue_name: 'Decks rogue' },
      wins: meta.rogue.wins,
    })
  }

  const restValue = rest.reduce((sum, row) => sum + row.appearances, 0)
  if (restValue > 0) {
    slices.push({
      key: 'otros',
      kind: 'other',
      label: `Otros (${rest.length} mazos)`,
      value: restValue,
      share: restValue / total,
      deck: null,
      members: rest,
      wins: rest.reduce((sum, row) => sum + row.wins, 0),
    })
  }
  return slices
}

export interface TournamentSlice extends ShareSlice {
  /** Los puestos que ocupó este mazo en el torneo, en orden. */
  placements: Placement[]
}

/**
 * Trozos del top de UN torneo: un trozo por mazo (arquetipo o rogue con
 * el mismo nombre), ordenados por cantidad y, en empate, por mejor puesto.
 */
export function buildTournamentSlices(placements: Placement[]): TournamentSlice[] {
  const total = placements.length
  const groups = new Map<string, { deck: DeckRef; label: string; placements: Placement[] }>()
  for (const p of placements) {
    const key = p.archetype
      ? `a-${p.archetype.id}`
      : `r-${p.rogue_name.trim().toLowerCase()}`
    const group = groups.get(key) ?? {
      deck: { archetype: p.archetype, rogue_name: p.rogue_name },
      label: p.archetype?.name ?? p.rogue_name,
      placements: [],
    }
    group.placements.push(p)
    groups.set(key, group)
  }
  return [...groups.entries()]
    .map(([key, g]) => ({
      key,
      kind: (g.deck.archetype ? 'archetype' : 'rogue') as SliceKind,
      label: g.label,
      value: g.placements.length,
      share: total ? g.placements.length / total : 0,
      deck: g.deck,
      placements: [...g.placements].sort((a, b) => a.position - b.position),
    }))
    .sort((a, b) => b.value - a.value || a.placements[0].position - b.placements[0].position)
}

/** El arquetipo de un trozo, si tiene uno. */
export function sliceArchetype(slice: ShareSlice): Archetype | null {
  return slice.deck?.archetype ?? null
}
