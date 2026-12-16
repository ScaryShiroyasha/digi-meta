/**
 * Generador de torneos de demostración.
 *
 * Es determinista: con la misma semilla y la misma fecha de término produce
 * siempre los mismos datos. Eso permite escribir tests con números exactos
 * (igual que los tests de la Fase 5 con datos controlados).
 */
import { addDays, daysBetween } from '@/lib/dates'
import { editionInForce, sortByRelease } from '@/lib/editions'
import type { Placement, TournamentDetail, EventType, TournamentStatus } from '../types'
import {
  ARCHETYPES,
  CHILE,
  EDITIONS,
  PLAYER_NAMES,
  ROGUE_NAMES,
  STORES,
  STORE_WEIGHTS,
  popularityIn,
  toPublicArchetype,
} from './seed'

/** Torneo completo como lo tendría la BD (incluye status, que la API pública no muestra). */
export interface MockTournament extends TournamentDetail {
  status: TournamentStatus
}

/**
 * Generador de números pseudoaleatorios "mulberry32". Math.random() no
 * acepta semilla; esto sí, y por eso los datos son reproducibles.
 */
export function createRandom(seed: number) {
  let state = seed >>> 0
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1))
  function weighted<T>(items: T[], weightOf: (item: T) => number): T {
    const total = items.reduce((sum, item) => sum + weightOf(item), 0)
    let roll = next() * total
    for (const item of items) {
      roll -= weightOf(item)
      if (roll <= 0) return item
    }
    return items[items.length - 1]
  }
  return { next, int, weighted }
}

const EVENT_TYPE_WEIGHTS: [EventType, number][] = [
  ['store', 55],
  ['evo_cup', 14],
  ['regulation_battle', 11],
  ['casual', 10],
  ['regional', 7],
  ['finals', 3],
]

const PARTICIPANTS: Record<EventType, [number, number]> = {
  store: [8, 28],
  evo_cup: [16, 44],
  regulation_battle: [8, 24],
  casual: [6, 14],
  regional: [36, 90],
  finals: [24, 48],
}

/** Tamaño del top según participantes: 4, 8 o 16, nunca mayor que los participantes. */
function topSizeFor(eventType: EventType, participants: number): number {
  if ((eventType === 'regional' || eventType === 'finals') && participants >= 32) return 16
  if (participants >= 16 && eventType !== 'casual') return 8
  return 4
}

export interface GenerateOptions {
  /** Último día con torneos ("AAAA-MM-DD"). */
  endDate: string
  /** Primer día con torneos. Por defecto, el lanzamiento de la primera edición. */
  startDate?: string
  seed?: number
}

export function generateTournaments({
  endDate,
  startDate = sortByRelease(EDITIONS)[0].release_date,
  seed = 2026,
}: GenerateOptions): MockTournament[] {
  const random = createRandom(seed)
  const editionOrder = sortByRelease(EDITIONS)
  const days = daysBetween(startDate, endDate)
  const tournaments: MockTournament[] = []
  let id = 1

  for (let offset = 0; offset <= days; offset++) {
    const date = addDays(startDate, offset)
    // Más torneos los fines de semana: 0 = domingo, 6 = sábado.
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay()
    const chance = weekday === 6 || weekday === 0 ? 0.75 : 0.22
    if (random.next() > chance) continue

    // El formato del día: la última edición lanzada. Define qué mazos existen.
    const edition = editionInForce(EDITIONS, date)
    if (!edition) continue
    const editionIndex = editionOrder.findIndex((e) => e.id === edition.id)

    const store = random.weighted(STORES, (s) => STORE_WEIGHTS[s.id])
    const eventType = random.weighted(EVENT_TYPE_WEIGHTS, ([, w]) => w)[0]
    const [minP, maxP] = PARTICIPANTS[eventType]
    const participants = random.int(minP, maxP)
    const topSize = topSizeFor(eventType, participants)

    const placements: Placement[] = []
    for (let position = 1; position <= topSize; position++) {
      const isRogue = random.next() < 0.05
      // Los puestos altos favorecen a los mazos con más "strength".
      const archetype = random.weighted(ARCHETYPES, (a) => {
        const popularity = popularityIn(a, editionIndex)
        return position <= 2 ? popularity * a.strength ** 2 : popularity
      })
      const hasPlayer = random.next() > 0.15
      const hasDecklist = random.next() < 0.4
      placements.push({
        position,
        player_name: hasPlayer ? PLAYER_NAMES[random.int(0, PLAYER_NAMES.length - 1)] : '',
        archetype: isRogue ? null : toPublicArchetype(archetype),
        rogue_name: isRogue ? ROGUE_NAMES[random.int(0, ROGUE_NAMES.length - 1)] : '',
        decklist_url: hasDecklist ? `https://example.com/decklists/${id}-${position}` : '',
      })
    }

    // Los torneos de los últimos días a veces siguen esperando aprobación.
    const recent = daysBetween(date, endDate) <= 4
    const status: TournamentStatus = recent && random.next() < 0.5 ? 'pending' : 'approved'

    tournaments.push({
      id: id++,
      store,
      // Todas las tiendas de la demo son chilenas.
      country: CHILE,
      date,
      edition,
      event_type: eventType,
      participants,
      top_size: topSize,
      top4: placements.slice(0, 4),
      placements,
      status,
    })
  }

  // Más recientes primero, igual que Meta.ordering = ["-date", "-id"] en Django.
  return tournaments.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
}
