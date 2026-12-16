/**
 * Implementación de prueba de la API: misma forma (interfaz Api) que tendrá
 * el cliente HTTP real, pero responde con datos generados en memoria.
 *
 * Simula lo que hará Django:
 *  - la API pública sólo muestra torneos aprobados;
 *  - el listado está paginado como PageNumberPagination de DRF;
 *  - un id o slug inexistente responde 404;
 *  - un torneo nuevo queda "pending" hasta que lo apruebe un admin.
 */
import { addDays, todayISO } from '@/lib/dates'
import { releasedEditions } from '@/lib/editions'
import { PAGE_SIZE } from '../constants'
import { ApiError } from '../types'
import type { Api, EditionPoint, TournamentFilters } from '../types'
import { generateTournaments } from './generate'
import type { MockTournament } from './generate'
import { ARCHETYPES, COUNTRIES, EDITIONS, STORES, toPublicArchetype } from './seed'
import {
  applyStatsFilters,
  computeArchetypeStats,
  computeColorStats,
  computeMetaStats,
  computeTrendStats,
  toListItem,
} from './stats'

/** Espera artificial para que se vean los estados de carga (0 en los tests). */
const LATENCY_MS = import.meta.env.MODE === 'test' ? 0 : 350

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), LATENCY_MS))
}

const publicArchetypes = ARCHETYPES.map(toPublicArchetype)

/** `today` decide qué ediciones ya salieron (se fija en los tests). */
export function createMockApi(tournaments: MockTournament[], today = todayISO()): Api {
  // Copia propia: createTournament agrega elementos y no queremos tocar el arreglo original.
  const db = [...tournaments]

  function filterTournaments(filters: TournamentFilters) {
    return applyStatsFilters(db, filters).filter(
      (t) =>
        !filters.archetype || t.placements.some((p) => p.archetype?.slug === filters.archetype),
    )
  }

  /** La tendencia compara ediciones completas: sin filtro de edición ni de fechas. */
  function trendFor(filters: TournamentFilters) {
    return computeTrendStats(
      applyStatsFilters(db, {
        ...filters,
        edition: undefined,
        date_from: undefined,
        date_to: undefined,
      }),
      releasedEditions(EDITIONS, today),
    )
  }

  return {
    async listTournaments(filters) {
      const all = filterTournaments(filters)
      const page = Math.max(1, filters.page ?? 1)
      const start = (page - 1) * PAGE_SIZE
      if (start > 0 && start >= all.length) throw new ApiError(404, 'Página inválida.')
      return delay({
        count: all.length,
        next: start + PAGE_SIZE < all.length ? `?page=${page + 1}` : null,
        previous: page > 1 ? `?page=${page - 1}` : null,
        results: all.slice(start, start + PAGE_SIZE).map(toListItem),
      })
    },

    async getTournament(id) {
      const found = db.find((t) => t.id === id && t.status === 'approved')
      if (!found) throw new ApiError(404, 'No encontrado.')
      // Sacamos "status": la API pública no lo expone.
      const { status: _status, ...detail } = found
      return delay(detail)
    },

    async createTournament(body) {
      const store = STORES.find((s) => s.id === body.store)
      if (!store) throw new ApiError(400, 'La tienda no existe.')
      const edition = EDITIONS.find((e) => e.id === body.edition)
      if (!edition) throw new ApiError(400, 'La edición no existe.')
      const country = COUNTRIES.find((c) => c.code === body.country)
      if (!country) throw new ApiError(400, 'El país no existe.')
      const id = Math.max(0, ...db.map((t) => t.id)) + 1
      const placements = body.placements.map((p) => ({
        ...p,
        archetype: publicArchetypes.find((a) => a.id === p.archetype) ?? null,
      }))
      db.push({
        id,
        store,
        country,
        date: body.date,
        edition,
        event_type: body.event_type,
        participants: body.participants,
        top_size: placements.length,
        top4: placements.slice(0, 4),
        placements,
        status: 'pending',
      })
      return delay({ id, status: 'pending' as const })
    },

    async listStores() {
      return delay(STORES)
    },

    async listArchetypes() {
      return delay([...publicArchetypes].sort((a, b) => a.name.localeCompare(b.name)))
    },

    async listCountries() {
      return delay([...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name, 'es')))
    },

    async listEditions() {
      return delay(EDITIONS)
    },

    async getMetaStats(filters) {
      return delay(computeMetaStats(applyStatsFilters(db, filters)))
    },

    async getTrendStats(filters) {
      return delay(trendFor(filters))
    },

    async getColorStats(filters) {
      return delay(computeColorStats(applyStatsFilters(db, filters)))
    },

    async getArchetypeStats(slug, filters) {
      const archetype = publicArchetypes.find((a) => a.slug === slug)
      if (!archetype) throw new ApiError(404, 'No encontrado.')
      const trend = trendFor(filters)
      const byEdition: EditionPoint[] =
        trend.series.find((s) => s.archetype.id === archetype.id)?.points ??
        trend.editions.map((e) => ({ edition: e.slug, appearances: 0, presence: 0 }))
      return delay(computeArchetypeStats(applyStatsFilters(db, filters), archetype, byEdition))
    },
  }
}

/** Los datos terminan ayer y cubren unos 8 meses hacia atrás. */
export const mockApi = createMockApi(generateTournaments({ endDate: addDays(todayISO(), -1) }))
