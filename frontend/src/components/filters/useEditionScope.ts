/**
 * Hook que resuelve "¿de qué edición estamos hablando?" a partir de ?edicion=.
 *
 * Necesita la lista de ediciones (viene de la API), así que mientras carga
 * devuelve `ready: false` y las páginas esperan antes de pedir estadísticas.
 */
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { queries } from '@/api/queries'
import type { Edition } from '@/api/types'
import { todayISO } from '@/lib/dates'
import {
  editionInForce,
  releasedEditions,
  resolveEdition,
  upcomingEdition,
} from '@/lib/editions'

export type EditionScope =
  | { ready: false; error: unknown }
  | {
      ready: true
      /** Ediciones ya lanzadas, de la más antigua a la más nueva. */
      released: Edition[]
      /** La vigente hoy. */
      current: Edition | null
      /** La elegida en la URL; null = todas. */
      selected: Edition | null
      /** La próxima anunciada, si hay. */
      upcoming: Edition | null
    }

/**
 * @param fallback qué mostrar si la URL no dice nada: la edición vigente
 *   (dashboard, inicio) o todas (listado de torneos).
 */
export function useEditionScope(fallback: 'current' | 'all' = 'current'): EditionScope {
  const [params] = useSearchParams()
  const editions = useQuery(queries.editions())
  if (!editions.data) return { ready: false, error: editions.error }

  const today = todayISO()
  const released = releasedEditions(editions.data, today)
  const current = editionInForce(editions.data, today)
  return {
    ready: true,
    released,
    current,
    selected: resolveEdition(params.get('edicion'), released, fallback === 'current' ? current : null),
    upcoming: upcomingEdition(editions.data, today),
  }
}
