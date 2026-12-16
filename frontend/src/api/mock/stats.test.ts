/**
 * Tests de las métricas con datos controlados: sabemos de antemano cuánto
 * debe dar cada número. Son los mismos casos que conviene probar en Django
 * en la Fase 5 (/api/stats/...).
 */
import { describe, expect, it } from 'vitest'
import type { Archetype, ColorName, Edition, Placement } from '../types'
import type { MockTournament } from './generate'
import {
  applyStatsFilters,
  computeArchetypeStats,
  computeColorStats,
  computeMetaStats,
  computeTrendStats,
} from './stats'

function arch(id: number, name: string, colors: ColorName[]): Archetype {
  return { id, name, slug: name.toLowerCase().replace(' ', '-'), colors, key_card: '', image_url: null }
}

const RED = arch(1, 'Rojo Mono', ['Red'])
const DUAL = arch(2, 'Azul Verde', ['Blue', 'Green'])
const MULTI = arch(3, 'Tricolor', ['Red', 'Blue', 'White'])

const ED_A: Edition = { id: 1, code: 'BT-A', name: 'Edición A', slug: 'bt-a', release_date: '2026-09-01' }
const ED_B: Edition = { id: 2, code: 'BT-B', name: 'Edición B', slug: 'bt-b', release_date: '2026-11-01' }

function place(position: number, archetype: Archetype | null): Placement {
  return {
    position,
    archetype,
    rogue_name: archetype ? '' : 'Rogue X',
    player_name: '',
    decklist_url: '',
  }
}

function tournament(
  id: number,
  date: string,
  edition: Edition,
  placements: Placement[],
  overrides: Partial<MockTournament> = {},
): MockTournament {
  return {
    id,
    date,
    edition,
    store: { id: 1, name: 'Tienda', city: 'Santiago' },
    country: { id: 1, code: 'CL', name: 'Chile', region: 'south_america' },
    event_type: 'store',
    participants: 16,
    top_size: placements.length,
    top4: placements.slice(0, 4),
    placements,
    status: 'approved',
    ...overrides,
  }
}

// 2 torneos aprobados de top 4 = 8 puestos en total, uno en cada edición.
//  Rojo Mono:  1°, 3° (torneo 1) y 2° (torneo 2) → 3 puestos, 1 victoria
//  Azul Verde: 2° (torneo 1) y 1° (torneo 2)    → 2 puestos, 1 victoria
//  Tricolor:   4° (torneo 1) y 3° (torneo 2)    → 2 puestos, 0 victorias
//  Rogue:      4° (torneo 2)                    → 1 puesto
const DATA: MockTournament[] = [
  tournament(1, '2026-10-05', ED_A, [place(1, RED), place(2, DUAL), place(3, RED), place(4, MULTI)]),
  tournament(2, '2026-11-12', ED_B, [place(1, DUAL), place(2, RED), place(3, MULTI), place(4, null)]),
  // Pendiente: no debe contar para nada.
  tournament(
    3,
    '2026-11-20',
    ED_B,
    [place(1, MULTI), place(2, MULTI), place(3, MULTI), place(4, MULTI)],
    { status: 'pending' },
  ),
]

const approved = applyStatsFilters(DATA, {})

describe('applyStatsFilters', () => {
  it('deja fuera los torneos que no están aprobados', () => {
    expect(approved.map((t) => t.id)).toEqual([1, 2])
  })

  it('filtra por edición', () => {
    expect(applyStatsFilters(DATA, { edition: 'bt-b' }).map((t) => t.id)).toEqual([2])
  })

  it('filtra por rango de fechas (ambos extremos incluidos)', () => {
    expect(applyStatsFilters(DATA, { date_from: '2026-11-12' }).map((t) => t.id)).toEqual([2])
    expect(applyStatsFilters(DATA, { date_to: '2026-10-05' }).map((t) => t.id)).toEqual([1])
  })
})

describe('computeMetaStats', () => {
  const meta = computeMetaStats(approved)

  it('cuenta torneos y puestos de top', () => {
    expect(meta.tournaments).toBe(2)
    expect(meta.total_slots).toBe(8)
  })

  it('calcula presencia, victorias y conversión por arquetipo', () => {
    const red = meta.rows.find((r) => r.archetype.id === RED.id)!
    expect(red.appearances).toBe(3)
    expect(red.wins).toBe(1)
    expect(red.presence).toBeCloseTo(3 / 8)
    expect(red.conversion).toBeCloseTo(1 / 3)
  })

  it('ordena por presencia y, en empate, por victorias', () => {
    expect(meta.rows.map((r) => r.archetype.name)).toEqual(['Rojo Mono', 'Azul Verde', 'Tricolor'])
  })

  it('informa los rogue aparte', () => {
    expect(meta.rogue).toEqual({ appearances: 1, wins: 0, presence: 1 / 8 })
  })

  it('las presencias de arquetipos + rogue suman 100 %', () => {
    const total = meta.rows.reduce((sum, r) => sum + r.presence, 0) + meta.rogue.presence
    expect(total).toBeCloseTo(1)
  })
})

describe('computeColorStats', () => {
  const colors = computeColorStats(approved)
  const byColor = Object.fromEntries(colors.rows.map((r) => [r.color, r.appearances]))

  it('un mono suma a su color y un dual suma a ambos', () => {
    expect(byColor.Red).toBe(3) // sólo Rojo Mono; el tricolor NO suma a Red
    expect(byColor.Blue).toBe(2)
    expect(byColor.Green).toBe(2)
  })

  it('3 o más colores van a Multicolor, no a cada color', () => {
    expect(byColor.Multicolor).toBe(2)
    expect(byColor.White).toBe(0)
  })

  it('los rogue no entran al gráfico, pero se cuentan', () => {
    expect(colors.rogue_slots).toBe(1)
    expect(colors.total_slots).toBe(8)
  })
})

describe('computeTrendStats', () => {
  const trend = computeTrendStats(approved, [ED_B, ED_A])

  it('ordena las ediciones de la más antigua a la más nueva', () => {
    expect(trend.editions.map((e) => e.code)).toEqual(['BT-A', 'BT-B'])
  })

  it('calcula la presencia de cada arquetipo dentro de cada edición', () => {
    const red = trend.series.find((s) => s.archetype.id === RED.id)!
    expect(red.points.map((p) => p.appearances)).toEqual([2, 1])
    expect(red.points.map((p) => p.presence)).toEqual([2 / 4, 1 / 4])
  })

  it('una edición sin torneos aparece con presencia 0', () => {
    const empty: Edition = { ...ED_B, id: 3, code: 'BT-C', slug: 'bt-c', release_date: '2026-12-01' }
    const withEmpty = computeTrendStats(approved, [ED_A, ED_B, empty])
    const red = withEmpty.series.find((s) => s.archetype.id === RED.id)!
    expect(red.points[2]).toEqual({ edition: 'bt-c', appearances: 0, presence: 0 })
  })
})

describe('computeArchetypeStats', () => {
  it('agrupa los resultados por posición y guarda el mejor', () => {
    const stats = computeArchetypeStats(approved, MULTI, [])
    expect(stats.best_finish).toBe(3)
    expect(stats.finishes).toEqual([
      { bucket: '1°', count: 0 },
      { bucket: '2°', count: 0 },
      { bucket: '3°–4°', count: 2 },
      { bucket: '5°–8°', count: 0 },
      { bucket: '9°–16°', count: 0 },
    ])
  })

  it('un arquetipo sin apariciones devuelve ceros, no un error', () => {
    const none = arch(99, 'Nadie', ['Black'])
    const stats = computeArchetypeStats(approved, none, [])
    expect(stats.appearances).toBe(0)
    expect(stats.best_finish).toBeNull()
    expect(stats.recent).toEqual([])
  })
})
