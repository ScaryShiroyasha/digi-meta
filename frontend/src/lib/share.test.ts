import { describe, expect, it } from 'vitest'
import type { Archetype, MetaRow, MetaStats, Placement } from '@/api/types'
import { donutArcs } from './donut'
import { buildMetaSlices, buildTournamentSlices } from './share'

const arch = (id: number): Archetype => ({
  id,
  name: `Mazo ${id}`,
  slug: `mazo-${id}`,
  colors: ['Blue'],
  key_card: '',
  image_url: null,
})

function meta(appearances: number[], rogue = 0): MetaStats {
  const total = appearances.reduce((a, b) => a + b, 0) + rogue
  const rows: MetaRow[] = appearances.map((n, i) => ({
    archetype: arch(i + 1),
    appearances: n,
    wins: i === 0 ? 2 : 0,
    presence: n / total,
    conversion: 0,
    best_finish: 1,
  }))
  return {
    tournaments: 10,
    total_slots: total,
    rows,
    rogue: { appearances: rogue, wins: rogue ? 1 : 0, presence: rogue / total },
  }
}

describe('buildMetaSlices', () => {
  it('los trozos suman el 100 % de los puestos', () => {
    const slices = buildMetaSlices(meta([30, 20, 10, 5, 2, 1], 4))
    expect(slices.reduce((sum, s) => sum + s.share, 0)).toBeCloseTo(1)
    expect(slices.reduce((sum, s) => sum + s.value, 0)).toBe(72)
  })

  it('junta en "Otros" a los que no alcanzan el mínimo', () => {
    // 1 y 2 de 100 puestos quedan bajo el 2 %... el 2 % exacto sí tiene trozo.
    const slices = buildMetaSlices(meta([50, 30, 15, 2, 1, 1, 1]))
    const otros = slices.find((s) => s.kind === 'other')!
    expect(otros.members?.map((r) => r.appearances)).toEqual([1, 1, 1])
    expect(otros.label).toBe('Otros (3 mazos)')
  })

  it('respeta el máximo de trozos propios', () => {
    const slices = buildMetaSlices(meta([10, 10, 10, 10, 10, 10]), { maxSlices: 4 })
    expect(slices.filter((s) => s.kind === 'archetype')).toHaveLength(4)
    expect(slices.find((s) => s.kind === 'other')?.value).toBe(20)
  })

  it('los rogue van en su propio trozo', () => {
    const rogue = buildMetaSlices(meta([10, 5], 5)).find((s) => s.kind === 'rogue')
    expect(rogue).toMatchObject({ value: 5, wins: 1, deck: { archetype: null } })
  })

  it('sin puestos no hay trozos', () => {
    expect(buildMetaSlices(meta([]))).toEqual([])
  })
})

describe('buildTournamentSlices', () => {
  const place = (position: number, archetype: Archetype | null, rogue = ''): Placement => ({
    position,
    archetype,
    rogue_name: rogue,
    player_name: '',
    decklist_url: '',
  })

  it('agrupa por mazo y ordena por cantidad y mejor puesto', () => {
    const slices = buildTournamentSlices([
      place(1, arch(2)),
      place(2, arch(1)),
      place(3, arch(1)),
      place(4, null, 'Gammamon'),
      place(5, null, 'gammamon '),
      place(6, arch(3)),
    ])
    expect(slices.map((s) => [s.label, s.value])).toEqual([
      ['Mazo 1', 2],
      ['Gammamon', 2],
      ['Mazo 2', 1],
      ['Mazo 3', 1],
    ])
    expect(slices[0].placements.map((p) => p.position)).toEqual([2, 3])
    expect(slices[0].share).toBeCloseTo(2 / 6)
  })
})

describe('donutArcs', () => {
  const opts = { cx: 100, cy: 100, outer: 90, inner: 55 }

  it('reparte la vuelta completa en proporción a los valores, desde las 12', () => {
    const arcs = donutArcs(
      [
        { key: 'a', value: 1 },
        { key: 'b', value: 3 },
      ],
      opts,
    )
    expect(arcs[0].start).toBe(0)
    expect(arcs[0].end).toBeCloseTo(Math.PI / 2)
    expect(arcs[1].end).toBeCloseTo(Math.PI * 2)
  })

  it('un solo trozo dibuja el anillo completo', () => {
    const [arc] = donutArcs([{ key: 'a', value: 5 }], opts)
    expect(arc.path).toContain('A 90 90 0 1 1')
    expect(arc.showLabel).toBe(true)
  })

  it('no escribe el % en trozos demasiado angostos', () => {
    const arcs = donutArcs(
      [
        { key: 'grande', value: 99 },
        { key: 'chico', value: 1 },
      ],
      opts,
    )
    expect(arcs.find((a) => a.key === 'chico')?.showLabel).toBe(false)
  })

  it('ignora valores en cero', () => {
    expect(donutArcs([{ key: 'a', value: 0 }], opts)).toEqual([])
  })
})
