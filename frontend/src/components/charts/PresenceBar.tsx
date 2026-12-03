/**
 * Barra horizontal delgada para una proporción. `max` permite escalar la
 * barra respecto del valor más alto de la lista (así la más larga llena el
 * ancho y las diferencias se ven mejor). El número va siempre al lado: la
 * barra acompaña, no reemplaza al dato.
 */
interface PresenceBarProps {
  value: number
  max: number
  className?: string
}

export function PresenceBar({ value, max, className = '' }: PresenceBarProps) {
  const width = max > 0 ? Math.max(1.5, (value / max) * 100) : 0
  return (
    <div aria-hidden className={`h-1.5 w-full rounded-full bg-linea/70 ${className}`}>
      <div className="h-full rounded-full bg-tinta-2" style={{ width: `${width}%` }} />
    </div>
  )
}
