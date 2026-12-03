/**
 * Nombre de un mazo con su franja de color. Si es un arquetipo conocido,
 * enlaza a su ficha; si es rogue, muestra el nombre y la etiqueta "rogue".
 */
import { Link } from 'react-router'
import type { DeckRef } from '@/api/types'
import { ColorSpine } from './ColorSpine'

interface DeckNameProps {
  deck: DeckRef
  size?: 'sm' | 'md' | 'lg'
  /** false para no enlazar (p. ej. dentro de un link que ya envuelve la fila). */
  link?: boolean
  /** Query string a conservar en el link (p. ej. los filtros del dashboard). */
  search?: string
  className?: string
}

const SIZES = {
  sm: { spine: 'h-4 w-1.5', text: 'text-sm', gap: 'gap-2' },
  md: { spine: 'h-5 w-2', text: 'text-base', gap: 'gap-2.5' },
  lg: { spine: 'h-7 w-2.5', text: 'text-lg font-cond font-semibold', gap: 'gap-3' },
}

export function DeckName({
  deck,
  size = 'md',
  link = true,
  search = '',
  className = '',
}: DeckNameProps) {
  const s = SIZES[size]
  const name = deck.archetype?.name ?? deck.rogue_name
  const content = (
    <>
      <ColorSpine colors={deck.archetype?.colors ?? null} className={s.spine} />
      <span className="truncate">{name}</span>
      {!deck.archetype && (
        <span className="shrink-0 rounded-sm border border-linea-2 px-1.5 text-xs text-tinta-2">
          rogue
        </span>
      )}
    </>
  )

  const base = `inline-flex min-w-0 items-center align-middle ${s.gap} ${s.text} ${className}`
  if (deck.archetype && link) {
    return (
      <Link to={`/arquetipos/${deck.archetype.slug}${search}`} className={`${base} link`}>
        {content}
      </Link>
    )
  }
  return <span className={base}>{content}</span>
}
