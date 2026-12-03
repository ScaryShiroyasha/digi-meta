import { describe, expect, it } from 'vitest'
import { readStatsFilters, readTournamentFilters, withParam } from './filters'

const TODAY = '2026-12-03'

describe('readStatsFilters', () => {
  it('sin parámetros usa los últimos 90 días', () => {
    expect(readStatsFilters(new URLSearchParams(), TODAY)).toEqual({
      format: undefined,
      store: undefined,
      date_from: '2026-09-04',
    })
  })

  it('"todo" no pone fecha de inicio', () => {
    expect(readStatsFilters(new URLSearchParams('periodo=todo'), TODAY).date_from).toBeUndefined()
  })

  it('ignora valores inválidos en vez de romper la página', () => {
    const filters = readStatsFilters(new URLSearchParams('formato=pokemon&tienda=-3'), TODAY)
    expect(filters.format).toBeUndefined()
    expect(filters.store).toBeUndefined()
  })

  it('traduce los nombres de la URL a los de la API', () => {
    const filters = readStatsFilters(new URLSearchParams('formato=evo_cup&tienda=2'), TODAY)
    expect(filters).toMatchObject({ format: 'evo_cup', store: 2 })
  })
})

describe('readTournamentFilters', () => {
  it('lee fechas, arquetipo y página', () => {
    const params = new URLSearchParams('desde=2026-10-01&hasta=2026-10-31&arquetipo=blue-flare&pagina=2')
    expect(readTournamentFilters(params)).toMatchObject({
      date_from: '2026-10-01',
      date_to: '2026-10-31',
      archetype: 'blue-flare',
      page: 2,
    })
  })

  it('descarta una fecha mal escrita', () => {
    expect(readTournamentFilters(new URLSearchParams('desde=ayer')).date_from).toBeUndefined()
  })
})

describe('withParam', () => {
  it('al cambiar un filtro vuelve a la página 1', () => {
    const next = withParam(new URLSearchParams('pagina=4&formato=casual'), 'tienda', '2')
    expect(next.get('pagina')).toBeNull()
    expect(next.get('tienda')).toBe('2')
  })

  it('con un valor vacío borra el parámetro', () => {
    expect(withParam(new URLSearchParams('formato=casual'), 'formato', undefined).has('formato')).toBe(false)
  })

  it('no modifica los parámetros originales', () => {
    const original = new URLSearchParams('formato=casual')
    withParam(original, 'formato', 'finals')
    expect(original.get('formato')).toBe('casual')
  })
})
