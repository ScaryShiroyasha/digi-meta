/**
 * Comparación del meta entre dos ediciones: qué mazos entraron, salieron,
 * subieron o bajaron.
 *
 * Se calcula en el frontend a partir de dos respuestas de /api/stats/meta/
 * (una por edición), así el backend no necesita otro endpoint. Las
 * definiciones están en docs/decisiones/0003-ediciones-e-imagenes.md.
 */
import type { Archetype, MetaRow, MetaStats } from '@/api/types'

/** "En el meta" = ocupa al menos el 3 % de los puestos de top de la edición. */
export const META_THRESHOLD = 0.03

/** Un cambio cuenta como "subió" o "bajó" desde 2 puntos porcentuales. */
export const MOVE_THRESHOLD = 0.02

/** Bajo esta cantidad de torneos, una edición tiene muy pocos datos. */
export const FEW_TOURNAMENTS = 10

export type Movement = 'entered' | 'dropped' | 'rose' | 'fell' | 'steady' | 'outside'

export interface Side {
  appearances: number
  wins: number
  presence: number
}

export interface CompareRow {
  archetype: Archetype
  before: Side
  after: Side
  /** after.presence − before.presence (0,05 = 5 puntos porcentuales). */
  delta: number
  movement: Movement
  /** No tuvo ni una aparición en la edición anterior. */
  isNew: boolean
}

const EMPTY: Side = { appearances: 0, wins: 0, presence: 0 }

function side(row: MetaRow | undefined): Side {
  return row ? { appearances: row.appearances, wins: row.wins, presence: row.presence } : EMPTY
}

export function classify(before: number, after: number): Movement {
  const wasIn = before >= META_THRESHOLD
  const isIn = after >= META_THRESHOLD
  if (!wasIn && isIn) return 'entered'
  if (wasIn && !isIn) return 'dropped'
  if (!wasIn && !isIn) return 'outside'
  const delta = after - before
  // Redondeo a 4 decimales: evita que 0,0199999 por punto flotante no cuente como 2 pp.
  const rounded = Math.round(delta * 10000) / 10000
  if (rounded >= MOVE_THRESHOLD) return 'rose'
  if (rounded <= -MOVE_THRESHOLD) return 'fell'
  return 'steady'
}

/** Une los arquetipos de ambas ediciones y clasifica cada uno. */
export function compareMeta(before: MetaStats, after: MetaStats): CompareRow[] {
  const ids = new Map<number, Archetype>()
  for (const row of [...before.rows, ...after.rows]) ids.set(row.archetype.id, row.archetype)

  return [...ids.values()]
    .map((archetype) => {
      const b = side(before.rows.find((r) => r.archetype.id === archetype.id))
      const a = side(after.rows.find((r) => r.archetype.id === archetype.id))
      return {
        archetype,
        before: b,
        after: a,
        delta: a.presence - b.presence,
        movement: classify(b.presence, a.presence),
        isNew: b.appearances === 0,
      }
    })
    .sort((x, y) => y.after.presence - x.after.presence || y.before.presence - x.before.presence)
}

/** Agrupa las filas para las cuatro listas de la página, cada una en su orden natural. */
export function groupMovements(rows: CompareRow[]) {
  const by = (movement: Movement) => rows.filter((r) => r.movement === movement)
  return {
    entered: by('entered').sort((a, b) => b.after.presence - a.after.presence),
    dropped: by('dropped').sort((a, b) => b.before.presence - a.before.presence),
    rose: by('rose').sort((a, b) => b.delta - a.delta),
    fell: by('fell').sort((a, b) => a.delta - b.delta),
  }
}
