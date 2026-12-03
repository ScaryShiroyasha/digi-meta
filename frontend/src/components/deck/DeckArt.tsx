/**
 * La imagen de la carta clave de un mazo, recortada en el arte.
 *
 * Mientras un arquetipo no tenga imagen (o si la imagen no carga), muestra
 * un marcador: los colores del mazo de fondo y sus iniciales en matriz de
 * puntos. Abajo lleva siempre una franja con los colores del mazo, así la
 * identidad de color no depende de la imagen.
 */
import { useState } from 'react'
import type { DeckRef } from '@/api/types'
import { deckInitials } from '@/lib/deck'
import { GAME_COLOR_ORDER, GAME_COLOR_VAR } from './gameColors'

type Size = 'xs' | 'sm' | 'md' | 'lg'

const SIZES: Record<Size, { box: string; text: string; strip: string }> = {
  xs: { box: 'size-7 rounded-[4px]', text: 'text-[0.7rem]', strip: 'h-[3px]' },
  sm: { box: 'size-9 rounded-[5px]', text: 'text-sm', strip: 'h-[3px]' },
  md: { box: 'size-12 rounded-md', text: 'text-lg', strip: 'h-1' },
  // lg tiene proporción de carta (3:4) y muestra más del arte.
  lg: { box: 'h-32 w-24 rounded-lg sm:h-40 sm:w-30', text: 'text-4xl', strip: 'h-1.5' },
}

interface DeckArtProps {
  deck: DeckRef
  size?: Size
  className?: string
}

export function DeckArt({ deck, size = 'sm', className = '' }: DeckArtProps) {
  const [failed, setFailed] = useState(false)
  const s = SIZES[size]
  const colors = deck.archetype
    ? [...deck.archetype.colors].sort(
        (a, b) => GAME_COLOR_ORDER.indexOf(a) - GAME_COLOR_ORDER.indexOf(b),
      )
    : []
  const image = deck.archetype?.image_url
  const name = deck.archetype?.name ?? deck.rogue_name

  // Fondo del marcador: una banda diagonal por color, como el marco de la carta.
  const background =
    colors.length > 0
      ? `linear-gradient(135deg, ${colors
          .map((c, i) => {
            const from = (i / colors.length) * 100
            const to = ((i + 1) / colors.length) * 100
            return `${GAME_COLOR_VAR[c]} ${from}% ${to}%`
          })
          .join(', ')})`
      : 'repeating-linear-gradient(135deg, var(--color-linea-2) 0 4px, var(--color-panel-2) 4px 8px)'

  return (
    <span
      aria-hidden
      className={`relative inline-block shrink-0 overflow-hidden bg-panel-2 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.16)] ${s.box} ${className}`}
    >
      {image && !failed ? (
        <img
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          // El arte del personaje está en la mitad superior de la carta.
          className="size-full object-cover object-[50%_28%]"
        />
      ) : (
        <span className="absolute inset-0" style={{ background }}>
          <span className="absolute inset-0 bg-noche/60" />
          <span
            className={`absolute inset-0 grid place-items-center pb-[3px] font-dot font-black leading-none text-tinta [text-shadow:0_1px_2px_rgb(0_0_0/0.6)] ${s.text}`}
          >
            {deck.archetype ? deckInitials(name) : '?'}
          </span>
        </span>
      )}
      {colors.length > 0 && (
        <span className={`absolute inset-x-0 bottom-0 flex ${s.strip}`}>
          {colors.map((c) => (
            <span key={c} className="flex-1" style={{ background: GAME_COLOR_VAR[c] }} />
          ))}
        </span>
      )}
    </span>
  )
}
