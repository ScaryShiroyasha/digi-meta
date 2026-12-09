/**
 * La "franja de color" de un mazo: el elemento visual que se repite en toda
 * la app. Como la banda de color del marco de una carta, muestra los colores
 * del arquetipo en segmentos iguales.
 *
 * El anillo semitransparente hace que Negro se vea sobre el fondo oscuro.
 * Un deck rogue (sin colores registrados) se dibuja con rayas neutras.
 */
import type { ColorName } from '@/api/types'
import { COLOR_LABELS } from '@/lib/labels'
import { GAME_COLOR_ORDER, GAME_COLOR_VAR } from './gameColors'

interface ColorSpineProps {
  /** null = deck rogue. */
  colors: ColorName[] | null
  orientation?: 'vertical' | 'horizontal'
  className?: string
}

export function ColorSpine({ colors, orientation = 'vertical', className = '' }: ColorSpineProps) {
  const vertical = orientation === 'vertical'
  const sorted = colors
    ? [...colors].sort((a, b) => GAME_COLOR_ORDER.indexOf(a) - GAME_COLOR_ORDER.indexOf(b))
    : null
  const label = sorted ? sorted.map((c) => COLOR_LABELS[c]).join(', ') : 'Colores no registrados'

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`inline-flex shrink-0 overflow-hidden rounded-sm shadow-[inset_0_0_0_1px_rgb(255_255_255/0.22)] ${
        vertical ? 'flex-col' : 'flex-row'
      } ${className}`}
    >
      {sorted && sorted.length > 0 ? (
        sorted.map((color) => (
          <span
            key={color}
            className="flex-1"
            style={{ background: GAME_COLOR_VAR[color] }}
          />
        ))
      ) : (
        <span
          className="flex-1"
          style={{
            background:
              'repeating-linear-gradient(135deg, var(--color-linea-2) 0 3px, transparent 3px 6px)',
          }}
        />
      )}
    </span>
  )
}
