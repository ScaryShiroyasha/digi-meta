/**
 * Logo: una columna con los 7 colores del juego (como la banda de color de
 * una carta) y el nombre en tipografía de matriz de puntos.
 */
import { GAME_COLOR_ORDER, GAME_COLOR_VAR } from '@/components/deck/gameColors'

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        aria-hidden
        className="flex h-6 w-1.5 flex-col overflow-hidden rounded-[2px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.22)]"
      >
        {GAME_COLOR_ORDER.map((color) => (
          <span key={color} className="flex-1" style={{ background: GAME_COLOR_VAR[color] }} />
        ))}
      </span>
      <span className="font-dot text-2xl leading-none font-black">digimeta</span>
    </span>
  )
}
