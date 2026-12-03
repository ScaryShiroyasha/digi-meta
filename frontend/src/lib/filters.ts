/**
 * Filtros guardados en la URL (?formato=evo_cup&tienda=2...).
 *
 * ¿Por qué en la URL y no en useState? Porque así un filtro se puede
 * compartir por link, sobrevive a recargar la página y el botón "atrás"
 * del navegador funciona como el usuario espera.
 *
 * Los nombres en la URL van en español (los ve el usuario); al pedirle
 * datos a la API se traducen a los nombres de la API (format, store...).
 */
import type { StatsFilters, TournamentFilters } from '@/api/types'
import { addDays } from './dates'
import { isFormat } from './labels'

export type PeriodKey = '30d' | '90d' | '180d' | 'todo'

export const PERIODS: { key: PeriodKey; label: string; days: number | null }[] = [
  { key: '30d', label: '30 días', days: 30 },
  { key: '90d', label: '90 días', days: 90 },
  { key: '180d', label: '6 meses', days: 180 },
  { key: 'todo', label: 'Todo', days: null },
]

export const DEFAULT_PERIOD: PeriodKey = '90d'

function readPositiveInt(value: string | null): number | undefined {
  if (!value) return undefined
  const n = Number(value)
  return Number.isInteger(n) && n > 0 ? n : undefined
}

function readISODate(value: string | null): string | undefined {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined
}

export function readPeriod(params: URLSearchParams): PeriodKey {
  const value = params.get('periodo')
  return PERIODS.some((p) => p.key === value) ? (value as PeriodKey) : DEFAULT_PERIOD
}

/** URL del dashboard → filtros de /api/stats/. Valores inválidos se ignoran. */
export function readStatsFilters(params: URLSearchParams, today: string): StatsFilters {
  const period = PERIODS.find((p) => p.key === readPeriod(params))
  const format = params.get('formato')
  return {
    format: isFormat(format) ? format : undefined,
    store: readPositiveInt(params.get('tienda')),
    date_from: period?.days ? addDays(today, -period.days) : undefined,
  }
}

/** URL del listado → filtros de /api/tournaments/. */
export function readTournamentFilters(params: URLSearchParams): TournamentFilters {
  const format = params.get('formato')
  return {
    format: isFormat(format) ? format : undefined,
    store: readPositiveInt(params.get('tienda')),
    archetype: params.get('arquetipo') || undefined,
    date_from: readISODate(params.get('desde')),
    date_to: readISODate(params.get('hasta')),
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

/** Cuántos filtros activos hay (sin contar página ni período). */
export function countActive(params: URLSearchParams, keys: string[]) {
  return keys.filter((k) => params.get(k)).length
}
