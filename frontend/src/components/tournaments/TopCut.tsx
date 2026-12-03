/**
 * El top de un torneo: posición en matriz de puntos + mazo + jugador.
 * Es un <ol> porque el contenido SÍ es una secuencia ordenada.
 */
import { ExternalLink } from 'lucide-react'
import type { Placement } from '@/api/types'
import { DeckName } from '@/components/deck/DeckName'
import { RankNumeral } from '@/components/deck/RankNumeral'

interface TopCutProps {
  placements: Placement[]
  /** Versión compacta (Inicio): sin decklist y con números más chicos. */
  compact?: boolean
}

export function TopCut({ placements, compact = false }: TopCutProps) {
  return (
    <ol className="divide-y divide-linea">
      {placements.map((p) => (
        <li
          key={p.position}
          className={`flex items-center gap-3 ${compact ? 'py-2.5' : 'py-3.5 sm:gap-4'}`}
        >
          <RankNumeral
            position={p.position}
            size={compact ? 'sm' : p.position <= 2 ? 'lg' : 'md'}
            className={compact ? 'w-7' : 'w-12 sm:w-14'}
          />
          <div className="min-w-0 flex-1">
            <DeckName deck={p} size={compact ? 'sm' : p.position === 1 ? 'lg' : 'md'} />
            {!compact && (
              <p className="mt-0.5 truncate pl-5 text-sm text-tinta-3">
                {p.player_name || 'Jugador sin nombre'}
              </p>
            )}
          </div>
          {!compact && p.decklist_url && (
            <a
              href={p.decklist_url}
              target="_blank"
              rel="noreferrer"
              className="link inline-flex shrink-0 items-center gap-1 text-sm text-tinta-2"
            >
              Decklist
              <ExternalLink aria-hidden className="size-3.5" />
              <span className="sr-only">(se abre en otra pestaña)</span>
            </a>
          )}
        </li>
      ))}
    </ol>
  )
}
