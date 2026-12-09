/**
 * Reglas de las ediciones (el formato de juego).
 *
 * Una edición rige desde su fecha de lanzamiento hasta que sale la
 * siguiente. Por eso la edición de un torneo se puede PROPONER a partir de
 * su fecha, aunque al final se guarda explícita (la elige quien reporta).
 */
import type { Edition } from '@/api/types'

/** Valor de ?edicion= que significa "sin filtrar por edición". */
export const ALL_EDITIONS = 'todas'

/** De la más antigua a la más nueva. No modifica el arreglo recibido. */
export function sortByRelease(editions: Edition[]): Edition[] {
  return [...editions].sort((a, b) => a.release_date.localeCompare(b.release_date))
}

/** Ediciones ya lanzadas a la fecha `today`, de la más antigua a la más nueva. */
export function releasedEditions(editions: Edition[], today: string): Edition[] {
  return sortByRelease(editions).filter((e) => e.release_date <= today)
}

/** La edición vigente en una fecha: la última lanzada hasta ese día (o null si ninguna). */
export function editionInForce(editions: Edition[], date: string): Edition | null {
  const released = releasedEditions(editions, date)
  return released[released.length - 1] ?? null
}

/** La edición anterior a `edition`, o null si es la primera. */
export function previousEdition(editions: Edition[], edition: Edition): Edition | null {
  const sorted = sortByRelease(editions)
  const index = sorted.findIndex((e) => e.id === edition.id)
  return index > 0 ? sorted[index - 1] : null
}

/** La próxima edición anunciada (lanzamiento después de `today`), si hay. */
export function upcomingEdition(editions: Edition[], today: string): Edition | null {
  return sortByRelease(editions).find((e) => e.release_date > today) ?? null
}

/**
 * Traduce el valor de ?edicion= a una edición concreta.
 *  - sin valor → `fallback` ("vigente" en el dashboard, "todas" en el listado);
 *  - "todas" → null (sin filtro);
 *  - un slug que no existe o que aún no sale → `fallback`.
 */
export function resolveEdition(
  value: string | null,
  released: Edition[],
  fallback: Edition | null,
): Edition | null {
  if (value === ALL_EDITIONS) return null
  return released.find((e) => e.slug === value) ?? fallback
}
