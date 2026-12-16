import { describe, expect, it } from 'vitest'
import { readStatsFilters, readTournamentFilters, withParam } from './filters'

describe('readStatsFilters', () => {
  it('usa la edición ya resuelta y traduce los nombres de la URL a los de la API', () => {
    const filters = readStatsFilters(new URLSearchParams('tipo=evo_cup&tienda=2'), 'bt-26')
    expect(filters).toEqual({ edition: 'bt-26', event_type: 'evo_cup', store: 2 })
  })

  it('sin edición (todas) no filtra por edición', () => {
    expect(readStatsFilters(new URLSearchParams(), undefined).edition).toBeUndefined()
  })

  it('ignora valores inválidos en vez de romper la página', () => {
    const filters = readStatsFilters(new URLSearchParams('tipo=pokemon&tienda=-3'), 'bt-26')
    expect(filters.event_type).toBeUndefined()
    expect(filters.store).toBeUndefined()
  })
})

describe('readTournamentFilters', () => {
  it('lee edición, arquetipo y página', () => {
    const params = new URLSearchParams('edicion=bt-25&arquetipo=blue-flare&pagina=2')
    expect(readTournamentFilters(params)).toMatchObject({
      edition: 'bt-25',
      archetype: 'blue-flare',
      page: 2,
    })
  })

  it('"todas" significa sin filtro de edición', () => {
    expect(readTournamentFilters(new URLSearchParams('edicion=todas')).edition).toBeUndefined()
  })
})

describe('withParam', () => {
  it('al cambiar un filtro vuelve a la página 1', () => {
    const next = withParam(new URLSearchParams('pagina=4&tipo=casual'), 'tienda', '2')
    expect(next.get('pagina')).toBeNull()
    expect(next.get('tienda')).toBe('2')
  })

  it('con un valor vacío borra el parámetro', () => {
    expect(withParam(new URLSearchParams('tipo=casual'), 'tipo', undefined).has('tipo')).toBe(false)
  })

  it('no modifica los parámetros originales', () => {
    const original = new URLSearchParams('tipo=casual')
    withParam(original, 'tipo', 'finals')
    expect(original.get('tipo')).toBe('casual')
  })
})
