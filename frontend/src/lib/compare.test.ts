/**
 * Tests de la comparación entre ediciones. Cada caso fija una definición
 * de docs/decisiones/0003-ediciones-e-imagenes.md.
 */
import { describe, expect, it } from 'vitest'
import type { Archetype, MetaRow, MetaStats } from '@/api/types'
import { classify, compareMeta, groupMovements } from './compare'

const arch = (id: number, name: string): Archetype => ({
  id,
  name,
  slug: name.toLowerCase(),
  colors: ['Red'],
  key_card: '',
  image_url: null,
})

function stats(rows: [Archetype, number, number][]): MetaStats {
  // [arquetipo, apariciones, victorias] sobre 100 puestos: presencia = apariciones / 100.
  const metaRows: MetaRow[] = rows.map(([archetype, appearances, wins]) => ({
    archetype,
    appearances,
    wins,
    presence: appearances / 100,
    conversion: appearances ? wins / appearances : 0,
    best_finish: wins > 0 ? 1 : 3,
  }))
  return {
    tournaments: 20,
    total_slots: 100,
    rows: metaRows,
    rogue: { appearances: 0, wins: 0, presence: 0 },
  }
}

describe('classify (umbral del meta 3 %, movimiento 2 pp)', () => {
  it('entra al meta al cruzar el 3 % hacia arriba', () => {
    expect(classify(0.01, 0.05)).toBe('entered')
    expect(classify(0.029, 0.03)).toBe('entered')
  })

  it('sale del meta al bajar del 3 %', () => {
    expect(classify(0.06, 0.02)).toBe('dropped')
  })

  it('dentro del meta, sube o baja desde 2 pp', () => {
    expect(classify(0.05, 0.07)).toBe('rose')
    expect(classify(0.09, 0.07)).toBe('fell')
    expect(classify(0.05, 0.065)).toBe('steady')
  })

  it('fuera del meta en ambas no es un movimiento', () => {
    expect(classify(0.01, 0.02)).toBe('outside')
  })
})

describe('compareMeta', () => {
  const A = arch(1, 'Aumenta')
  const B = arch(2, 'Baja')
  const N = arch(3, 'Nuevo')
  const S = arch(4, 'Sale')

  const before = stats([
    [A, 5, 1],
    [B, 12, 3],
    [S, 6, 1],
  ])
  const after = stats([
    [A, 10, 2],
    [B, 8, 1],
    [N, 7, 2],
  ])
  const rows = compareMeta(before, after)

  it('une los arquetipos de ambas ediciones (los que faltan cuentan como 0)', () => {
    expect(rows.map((r) => r.archetype.name).sort()).toEqual(['Aumenta', 'Baja', 'Nuevo', 'Sale'])
    const sale = rows.find((r) => r.archetype.id === S.id)!
    expect(sale.after).toEqual({ appearances: 0, wins: 0, presence: 0 })
  })

  it('marca como nuevo al que no tuvo apariciones antes', () => {
    expect(rows.find((r) => r.archetype.id === N.id)?.isNew).toBe(true)
    expect(rows.find((r) => r.archetype.id === A.id)?.isNew).toBe(false)
  })

  it('agrupa en entraron / salieron / subieron / bajaron', () => {
    const groups = groupMovements(rows)
    expect(groups.entered.map((r) => r.archetype.name)).toEqual(['Nuevo'])
    expect(groups.dropped.map((r) => r.archetype.name)).toEqual(['Sale'])
    expect(groups.rose.map((r) => r.archetype.name)).toEqual(['Aumenta'])
    expect(groups.fell.map((r) => r.archetype.name)).toEqual(['Baja'])
  })

  it('la diferencia es en puntos de presencia', () => {
    expect(rows.find((r) => r.archetype.id === A.id)?.delta).toBeCloseTo(0.05)
  })
})
