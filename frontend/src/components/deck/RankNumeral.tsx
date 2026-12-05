/**
 * Número de posición en el top, en tipografía de matriz de puntos.
 * Es el único lugar (además del logo) donde aparece esa tipografía.
 */
interface RankNumeralProps {
  position: number
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const SIZES = {
  sm: 'text-xl',
  md: 'text-3xl',
  lg: 'text-[2.75rem]',
}

export function RankNumeral({ position, size = 'md', className = '' }: RankNumeralProps) {
  return (
    <span
      className={`inline-block shrink-0 font-dot leading-none font-black tabular-nums ${SIZES[size]} ${
        position === 1 ? 'text-acento' : 'text-tinta-2'
      } ${className}`}
    >
      <span aria-hidden>{position}</span>
      <span className="sr-only">{position}° lugar</span>
    </span>
  )
}
