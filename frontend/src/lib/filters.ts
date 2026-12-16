/**
 * Filtros guardados en la URL (?edicion=bt-26&tipo=evo_cup&tienda=2...).
 *
 * ¿Por qué en la URL y no en useState? Porque así un filtro se puede
 * compartir por link, sobrevive a recargar la página y el botón "atrás"
 * del navegador funciona como el usuario espera.
 *
 * Los nombres en la URL van en español (los ve el usuario); al pedirle
 * datos a la API se traducen a los nombres de la API (event_type, store...).
 */
import type { StatsFilters, TournamentFilters } from '@/api/types'
import { ALL_EDITIONS } from './editions'
import { isEventType } from './labels'
import { monthDateRange } from './months'

function readPositiveInt(value: string | null): number | undefined {
  if (!value) return undefined
  const n = Number(value)
  return Number.isInteger(n) && n > 0 ? n : undefined
}

/**
 * URL del dashboard → filtros de /api/stats/. Valores inválidos se ignoran.
 * La edición y el mes llegan ya resueltos (los valida la página, que sabe
 * qué ediciones y meses existen).
 */
export function readStatsFilters(
  params: URLSearchParams,
  edition: string | undefined,
  month?: string,
): StatsFilters {
  const eventType = params.get('tipo')
  const range = month ? monthDateRange(month) : undefined
  return {
    edition,
    event_type: isEventType(eventType) ? eventType : undefined,
    store: readPositiveInt(params.get('tienda')),
    date_from: range?.from,
    date_to: range?.to,
  }
}

/** URL del listado → filtros de /api/tournaments/ (sin edición = todas). */
export function readTournamentFilters(params: URLSearchParams): TournamentFilters {
  const eventType = params.get('tipo')
  const edition = params.get('edicion')
  return {
    edition: edition && edition !== ALL_EDITIONS ? edition : undefined,
    event_type: isEventType(eventType) ? eventType : undefined,
    store: readPositiveInt(params.get('tienda')),
    archetype: params.get('arquetipo') || undefined,
    page: readPositiveInt(params.get('pagina')),
  }
}

/**
 * Devuelve una copia de los parámetros con `key` cambiado (o borrado si el
 * valor es vacío). Si cambia un filtro, se vuelve a la página 1.
 */
export function withParam(params: URLSearchParams, key: string, value: string | undefined) {
  const next = new URLSearchParams(params)
  if (value) next.set(key, value)
  else next.delete(key)
  if (key !== 'pagina') next.delete('pagina')
  return next
}

/** Cuántos filtros activos hay (sin contar la página). */
export function countActive(params: URLSearchParams, keys: string[]) {
  return keys.filter((k) => params.get(k)).length
}
