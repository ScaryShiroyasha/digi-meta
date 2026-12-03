/**
 * Tests de las métricas con datos controlados: sabemos de antemano cuánto
 * debe dar cada número. Son los mismos casos que conviene probar en Django
 * en la Fase 5 (/api/stats/...).
 */
import { describe, expect, it } from 'vitest'
import type { Archetype, Placement } from '../types'
import type { MockTournament } from './generate'
import {
  applyStatsFilters,
  computeArchetypeStats,
  computeColorStats,
  computeMetaStats,
  computeTrendStats,
} from './stats'

const RED: Archetype = { id: 1, name: 'Rojo Mono', slug: 'rojo-mono', colors: ['Red'] }
const DUAL: Archetype = { id: 2, name: 'Azul Verde', slug: 'azul-verde', colors: ['Blue', 'Green'] }
const MULTI: Archetype = { id: 3, name: 'Tricolor', slug: 'tricolor', colors: ['Red', 'Blue', 'White'] }

function place(position: number, archetype: Archetype | null): Placement {
  return {
    position,
    archetype,
    rogue_name: archetype ? '' : 'Rogue X',
    player_name: '',
    decklist_url: '',
  }
}

function tournament(id: number, date: string, placements: Placement[], overrides: Partial<MockTournament> = {}): MockTournament {
  return {
    id,
    date,
    store: { id: 1, name: 'Tienda', city: 'Santiago' },
    format: 'store',
    participants: 16,
    top_size: placements.length,
    winner: { archetype: placements[0].archetype, rogue_name: placements[0].rogue_name },
    placements,
    status: 'approved',
    ...overrides,
  }
}

// 2 torneos aprobados de top 4 = 8 puestos en total.
//  Rojo Mono:  1°, 3° (torneo 1) y 2° (torneo 2) → 3 puestos, 1 victoria
//  Azul Verde: 2° (torneo 1) y 1° (torneo 2)    → 2 puestos, 1 victoria
//  Tricolor:   4° (torneo 1) y 3° (torneo 2)    → 2 puestos, 0 victorias
//  Rogue:      4° (torneo 2)                    → 1 puesto
const DATA: MockTournament[] = [
  tournament(1, '2026-10-05', [place(1, RED), place(2, DUAL), place(3, RED), place(4, MULTI)]),
  tournament(2, '2026-11-12', [place(1, DUAL), place(2, RED), place(3, MULTI), place(4, null)]),
  // Pendiente: no debe contar para nada.
  tournament(3, '2026-11-20', [place(1, MULTI), place(2, MULTI), place(3, MULTI), place(4, MULTI)], {
    status: 'pending',
  }),
]

const approved = applyStatsFilters(DATA, {})

describe('applyStatsFilters', () => {
  it('deja fuera los torneos que no están aprobados', () => {
    expect(approved.map((t) => t.id)).toEqual([1, 2])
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
  it('devuelve un punto por mes, con 0 en los meses sin apariciones', () => {
    const trend = computeTrendStats(approved, { from: '2026-09-01', to: '2026-11-30' })
    expect(trend.months).toEqual(['2026-09', '2026-10', '2026-11'])
    const red = trend.series.find((s) => s.archetype.id === RED.id)!
    expect(red.points.map((p) => p.appearances)).toEqual([0, 2, 1])
    expect(red.points.map((p) => p.presence)).toEqual([0, 2 / 4, 1 / 4])
  })
})

describe('computeArchetypeStats', () => {
  it('agrupa los resultados por posición y guarda el mejor', () => {
    const stats = computeArchetypeStats(approved, MULTI)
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
    const none: Archetype = { id: 99, name: 'Nadie', slug: 'nadie', colors: ['Black'] }
    const stats = computeArchetypeStats(approved, none)
    expect(stats.appearances).toBe(0)
    expect(stats.best_finish).toBeNull()
    expect(stats.recent).toEqual([])
  })
})
