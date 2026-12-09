/** Etiqueta compacta de edición ("BT-26"), con el nombre completo al pasar el mouse. */
import type { Edition } from '@/api/types'

export function EditionTag({ edition, className = '' }: { edition: Edition; className?: string }) {
  return (
    <span
      title={`${edition.code} ${edition.name}`}
      className={`inline-block rounded-sm border border-linea-2 px-1.5 py-px text-xs font-medium tabular-nums text-tinta-2 ${className}`}
    >
      {edition.code}
    </span>
  )
}
