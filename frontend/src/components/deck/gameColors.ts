import type { ColorBucket } from '@/api/types'

/** Color del juego → variable CSS del tema (ver styles/index.css). */
export const GAME_COLOR_VAR: Record<Exclude<ColorBucket, 'Multicolor'>, string> = {
  Red: 'var(--color-game-red)',
  Blue: 'var(--color-game-blue)',
  Yellow: 'var(--color-game-yellow)',
  Green: 'var(--color-game-green)',
  Black: 'var(--color-game-black)',
  Purple: 'var(--color-game-purple)',
  White: 'var(--color-game-white)',
}

/** Orden oficial de los colores (el mismo de la migración 0002_seed_colors). */
export const GAME_COLOR_ORDER = Object.keys(GAME_COLOR_VAR) as (keyof typeof GAME_COLOR_VAR)[]
