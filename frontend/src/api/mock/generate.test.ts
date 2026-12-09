/**
 * El generador debe producir datos que cumplan las mismas reglas que
 * exige el backend (docs/modelo-datos.md). Si no, las pantallas se
 * probarían con datos imposibles.
 */
import { describe, expect, it } from 'vitest'
import { editionInForce } from '@/lib/editions'
import { generateTournaments } from './generate'
import { EDITIONS } from './seed'

const data = generateTournaments({ endDate: '2026-11-30' })

describe('generateTournaments', () => {
  it('es determinista: misma semilla, mismos datos', () => {
    expect(generateTournaments({ endDate: '2026-11-30' })).toEqual(data)
  })

  it('cubre todas las ediciones lanzadas hasta la fecha final', () => {
    const codes = new Set(data.map((t) => t.edition.code))
    expect([...codes].sort()).toEqual(['BT-24', 'BT-25', 'BT-26'])
  })

  it('viene ordenado del más reciente al más antiguo', () => {
    const dates = data.map((t) => t.date)
    expect([...dates].sort().reverse()).toEqual(dates)
  })

  it('los mazos nuevos no aparecen antes de su edición', () => {
    const chronomonBefore = data.filter(
      (t) => t.edition.code !== 'BT-26' && t.placements.some((p) => p.archetype?.name === 'Chronomon'),
    )
    expect(chronomonBefore).toEqual([])
  })

  it.each(data.map((t) => [t.id, t] as const))('el torneo %i cumple las reglas del modelo', (_, t) => {
    expect([4, 8, 16]).toContain(t.top_size)
    expect(t.top_size).toBeLessThanOrEqual(t.participants)
    expect(t.participants).toBeGreaterThanOrEqual(4)
    expect(t.date <= '2026-11-30').toBe(true)
    // La edición es la vigente en la fecha del torneo.
    expect(t.edition).toEqual(editionInForce(EDITIONS, t.date))
    expect(t.placements.map((p) => p.position)).toEqual(
      Array.from({ length: t.top_size }, (_, i) => i + 1),
    )
    expect(t.top4).toEqual(t.placements.slice(0, 4))
    for (const p of t.placements) {
      // Arquetipo XOR rogue: exactamente uno de los dos.
      expect(p.archetype === null).toBe(p.rogue_name !== '')
    }
  })
})
