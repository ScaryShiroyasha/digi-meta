/**
 * El generador debe producir datos que cumplan las mismas reglas que
 * exige el backend (docs/modelo-datos.md). Si no, las pantallas se
 * probarían con datos imposibles.
 */
import { describe, expect, it } from 'vitest'
import { generateTournaments } from './generate'

const data = generateTournaments({ endDate: '2026-11-30' })

describe('generateTournaments', () => {
  it('es determinista: misma semilla, mismos datos', () => {
    expect(generateTournaments({ endDate: '2026-11-30' })).toEqual(data)
  })

  it('genera una cantidad razonable de torneos', () => {
    expect(data.length).toBeGreaterThan(60)
  })

  it('viene ordenado del más reciente al más antiguo', () => {
    const dates = data.map((t) => t.date)
    expect([...dates].sort().reverse()).toEqual(dates)
  })

  it.each(data.map((t) => [t.id, t] as const))('el torneo %i cumple las reglas del modelo', (_, t) => {
    expect([4, 8, 16]).toContain(t.top_size)
    expect(t.top_size).toBeLessThanOrEqual(t.participants)
    expect(t.participants).toBeGreaterThanOrEqual(4)
    expect(t.date <= '2026-11-30').toBe(true)
    expect(t.placements.map((p) => p.position)).toEqual(
      Array.from({ length: t.top_size }, (_, i) => i + 1),
    )
    for (const p of t.placements) {
      // Arquetipo XOR rogue: exactamente uno de los dos.
      expect(p.archetype === null).toBe(p.rogue_name !== '')
    }
  })
})
