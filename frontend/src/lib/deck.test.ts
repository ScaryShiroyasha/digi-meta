import { describe, expect, it } from 'vitest'
import { deckInitials } from './deck'

describe('deckInitials', () => {
  it.each([
    ['Blue Flare', 'BF'],
    ['Royal Knights', 'RK'],
    ['MirageGaogamon', 'MG'],
    ['Hudiemon', 'HU'],
    ['  ', '?'],
  ])('%s → %s', (name, expected) => {
    expect(deckInitials(name)).toBe(expected)
  })
})
