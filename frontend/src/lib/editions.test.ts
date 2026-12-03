import { describe, expect, it } from 'vitest'
import type { Edition } from '@/api/types'
import {
  editionInForce,
  previousEdition,
  releasedEditions,
  resolveEdition,
  upcomingEdition,
} from './editions'

const E = (id: number, code: string, release_date: string): Edition => ({
  id,
  code,
  name: code,
  slug: code.toLowerCase(),
  release_date,
})
// Desordenadas a propósito: las funciones no deben depender del orden.
const EDITIONS = [E(3, 'BT-26', '2026-09-04'), E(1, 'BT-24', '2026-01-23'), E(4, 'BT-27', '2026-12-11'), E(2, 'BT-25', '2026-05-22')]

describe('editionInForce', () => {
  it('es la última edición lanzada hasta ese día', () => {
    expect(editionInForce(EDITIONS, '2026-09-03')?.code).toBe('BT-25')
    expect(editionInForce(EDITIONS, '2026-09-04')?.code).toBe('BT-26')
  })

  it('antes de la primera edición no hay formato', () => {
    expect(editionInForce(EDITIONS, '2025-12-31')).toBeNull()
  })
})

describe('releasedEditions / upcomingEdition', () => {
  it('separa lo lanzado de lo anunciado', () => {
    expect(releasedEditions(EDITIONS, '2026-12-03').map((e) => e.code)).toEqual(['BT-24', 'BT-25', 'BT-26'])
    expect(upcomingEdition(EDITIONS, '2026-12-03')?.code).toBe('BT-27')
    expect(upcomingEdition(EDITIONS, '2026-12-11')).toBeNull()
  })
})

describe('previousEdition', () => {
  it('devuelve la anterior en orden de lanzamiento', () => {
    expect(previousEdition(EDITIONS, EDITIONS[0])?.code).toBe('BT-25')
    expect(previousEdition(EDITIONS, EDITIONS[1])).toBeNull()
  })
})

describe('resolveEdition', () => {
  const released = releasedEditions(EDITIONS, '2026-12-03')
  const current = released[released.length - 1]

  it('sin valor usa el valor por defecto', () => {
    expect(resolveEdition(null, released, current)?.code).toBe('BT-26')
    expect(resolveEdition(null, released, null)).toBeNull()
  })

  it('"todas" es null, aunque el defecto sea la vigente', () => {
    expect(resolveEdition('todas', released, current)).toBeNull()
  })

  it('una edición que aún no sale o que no existe cae al defecto', () => {
    expect(resolveEdition('bt-27', released, current)?.code).toBe('BT-26')
    expect(resolveEdition('xyz', released, current)?.code).toBe('BT-26')
  })
})
