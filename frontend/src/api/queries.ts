/**
 * "Fábricas" de consultas para TanStack Query.
 *
 * Cada función devuelve { queryKey, queryFn } listo para useQuery(). Tenerlas
 * juntas evita que dos páginas pidan lo mismo con claves distintas (y así
 * comparten la caché), y deja en un solo lugar la lista de todo lo que el
 * frontend le pide al servidor.
 *
 * La queryKey funciona como la "dirección" del dato en la caché: incluye los
 * filtros, así que cambiar un filtro = otra clave = otra petición.
 */
import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { api } from './client'
import type { StatsFilters, TournamentFilters } from './types'

/** Los catálogos cambian poco: los consideramos frescos por 10 minutos. */
const CATALOG_STALE_MS = 10 * 60 * 1000

export const queries = {
  tournaments: (filters: TournamentFilters) =>
    queryOptions({
      queryKey: ['tournaments', filters],
      queryFn: () => api.listTournaments(filters),
      // Mientras carga la página siguiente, deja visible la anterior
      // (en vez de vaciar la tabla y mostrar un esqueleto).
      placeholderData: keepPreviousData,
    }),

  tournament: (id: number) =>
    queryOptions({
      queryKey: ['tournaments', id],
      queryFn: () => api.getTournament(id),
    }),

  stores: () =>
    queryOptions({
      queryKey: ['stores'],
      queryFn: () => api.listStores(),
      staleTime: CATALOG_STALE_MS,
    }),

  archetypes: () =>
    queryOptions({
      queryKey: ['archetypes'],
      queryFn: () => api.listArchetypes(),
      staleTime: CATALOG_STALE_MS,
    }),

  countries: () =>
    queryOptions({
      queryKey: ['countries'],
      queryFn: () => api.listCountries(),
      staleTime: CATALOG_STALE_MS,
    }),

  editions: () =>
    queryOptions({
      queryKey: ['editions'],
      queryFn: () => api.listEditions(),
      staleTime: CATALOG_STALE_MS,
    }),

  metaStats: (filters: StatsFilters) =>
    queryOptions({
      queryKey: ['stats', 'meta', filters],
      queryFn: () => api.getMetaStats(filters),
      placeholderData: keepPreviousData,
    }),

  trendStats: (filters: StatsFilters) =>
    queryOptions({
      queryKey: ['stats', 'trend', filters],
      queryFn: () => api.getTrendStats(filters),
      placeholderData: keepPreviousData,
    }),

  colorStats: (filters: StatsFilters) =>
    queryOptions({
      queryKey: ['stats', 'colors', filters],
      queryFn: () => api.getColorStats(filters),
      placeholderData: keepPreviousData,
    }),

  archetypeStats: (slug: string, filters: StatsFilters) =>
    queryOptions({
      queryKey: ['archetypes', slug, 'stats', filters],
      queryFn: () => api.getArchetypeStats(slug, filters),
      // Conserva lo anterior sólo si es el mismo arquetipo (cambió un filtro);
      // si navegas a otro arquetipo, no tiene sentido mostrar el anterior.
      placeholderData: (previous) => (previous?.archetype.slug === slug ? previous : undefined),
    }),
}
