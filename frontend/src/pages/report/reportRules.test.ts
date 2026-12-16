import { describe, expect, it } from 'vitest'
import {
  defaultValues,
  editionDaysEarly,
  editionWarning,
  emptyPlacement,
  toPayload,
  validateDate,
  validateDeck,
  validateDecklistUrl,
  validateEdition,
  validateParticipants,
} from './reportRules'
import type { Edition } from '@/api/types'

const BT26: Edition = { id: 3, code: 'BT-26', name: 'Timeless Bonds', slug: 'bt-26', release_date: '2026-09-04' }

describe('validateDate', () => {
  it('rechaza fechas futuras y acepta hoy', () => {
    expect(validateDate('2026-12-04', '2026-12-03')).toBe('La fecha no puede ser futura.')
    expect(validateDate('2026-12-03', '2026-12-03')).toBe(true)
  })
})

describe('validateEdition', () => {
  it('es obligatoria', () => {
    expect(validateEdition('', '2026-10-01', [BT26])).toMatch(/Elige la edición/)
  })

  it('acepta el día del lanzamiento y después, sin aviso', () => {
    expect(validateEdition('3', '2026-09-04', [BT26])).toBe(true)
    expect(editionWarning('3', '2026-09-04', [BT26])).toBeNull()
    expect(editionWarning('3', '2026-10-01', [BT26])).toBeNull()
  })

  it('hasta 90 días antes del lanzamiento: se acepta, pero con aviso (prerelease)', () => {
    expect(validateEdition('3', '2026-08-30', [BT26])).toBe(true)
    expect(editionWarning('3', '2026-08-30', [BT26])).toMatch(/5 días anterior al lanzamiento de BT-26/)
    // Justo en el límite: 2026-06-06 es 90 días antes del 4 de septiembre.
    expect(validateEdition('3', '2026-06-06', [BT26])).toBe(true)
    expect(editionWarning('3', '2026-06-06', [BT26])).toMatch(/90 días/)
  })

  it('más de 90 días antes: es un error', () => {
    expect(validateEdition('3', '2026-06-05', [BT26])).toMatch(/91 días después del torneo/)
    expect(editionWarning('3', '2026-06-05', [BT26])).toBeNull()
  })
})

describe('editionDaysEarly', () => {
  it('cuenta los días hasta el lanzamiento, y 0 si el torneo fue después', () => {
    expect(editionDaysEarly(BT26, '2026-09-01')).toBe(3)
    expect(editionDaysEarly(BT26, '2026-09-04')).toBe(0)
    expect(editionDaysEarly(BT26, '2026-12-01')).toBe(0)
  })
})

describe('validateParticipants', () => {
  it('exige al menos 4 jugadores', () => {
    expect(validateParticipants('3', 4)).toMatch(/al menos 4/)
  })

  it('no permite un top más grande que los participantes', () => {
    expect(validateParticipants('6', 8)).toBe('Con 6 jugadores no puede haber un top 8.')
    expect(validateParticipants('8', 8)).toBe(true)
  })

  it('rechaza decimales', () => {
    expect(validateParticipants('10.5', 4)).toBe('Debe ser un número entero.')
  })
})

describe('validateDeck (arquetipo XOR rogue)', () => {
  it('un deck conocido necesita arquetipo', () => {
    expect(validateDeck(emptyPlacement(1))).toMatch(/Elige el arquetipo/)
    expect(validateDeck({ ...emptyPlacement(1), archetype: '3' })).toBe(true)
  })

  it('un rogue necesita nombre (no basta con espacios)', () => {
    expect(validateDeck({ ...emptyPlacement(1), is_rogue: true, rogue_name: '  ' })).toMatch(/rogue/)
    expect(validateDeck({ ...emptyPlacement(1), is_rogue: true, rogue_name: 'Gammamon' })).toBe(true)
  })
})

describe('validateDecklistUrl', () => {
  it('es opcional', () => {
    expect(validateDecklistUrl('')).toBe(true)
  })

  it('exige http o https', () => {
    expect(validateDecklistUrl('https://example.com/lista')).toBe(true)
    expect(validateDecklistUrl('ftp://example.com')).toMatch(/https/)
    expect(validateDecklistUrl('mi lista')).toMatch(/no parece/i)
  })
})

describe('toPayload', () => {
  it('convierte tipos y manda arquetipo o rogue, nunca ambos', () => {
    const values = {
      ...defaultValues(),
      store: '2',
      date: '2026-11-28',
      edition: '3',
      event_type: 'evo_cup' as const,
      participants: '24',
      placements: [
        // El usuario eligió un arquetipo y después lo marcó como rogue:
        // el arquetipo elegido NO debe viajar en el payload.
        { ...emptyPlacement(1), archetype: '5', is_rogue: true, rogue_name: ' Gammamon ' },
        { ...emptyPlacement(2), archetype: '3', rogue_name: 'texto viejo' },
      ],
    }
    const payload = toPayload(values)
    expect(payload).toMatchObject({
      store: 2,
      country: 'CL',
      edition: 3,
      participants: 24,
      event_type: 'evo_cup',
    })
    expect(payload.placements[0]).toMatchObject({ archetype: null, rogue_name: 'Gammamon' })
    expect(payload.placements[1]).toMatchObject({ archetype: 3, rogue_name: '' })
  })
})
