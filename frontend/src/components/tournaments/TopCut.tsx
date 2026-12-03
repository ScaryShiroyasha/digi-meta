/**
 * El top de un torneo: posición en matriz de puntos + carta clave + mazo + jugador.
 * Es un <ol> porque el contenido SÍ es una secuencia ordenada.
 */
import { ExternalLink } from 'lucide-react'
import { Link } from 'react-router'
import type { Placement } from '@/api/types'
import { DeckArt } from '@/components/deck/DeckArt'
import { DeckName } from '@/components/deck/DeckName'
import { RankNumeral } from '@/components/deck/RankNumeral'

interface TopCutProps {
  placements: Placement[]
  /** Versión compacta (Inicio): sin jugador ni decklist. */
  compact?: boolean
}

export function TopCut({ placements, compact = false }: TopCutProps) {
  if (compact) {
    return (
      <ol className="divide-y divide-linea">
        {placements.map((p) => (
          <li key={p.position} className="flex items-center gap-3 py-2">
            <RankNumeral position={p.position} size="sm" className="w-6" />
            <DeckName deck={p} size="sm" art />
          </li>
        ))}
      </ol>
    )
  }

  return (
    <ol className="divide-y divide-linea">
      {placements.map((p) => {
        const name = p.archetype?.name ?? p.rogue_name
        const first = p.position === 1
        return (
          <li key={p.position} className="flex items-center gap-3 py-3 sm:gap-4">
            <RankNumeral
              position={p.position}
              size={p.position <= 2 ? 'lg' : 'md'}
              className="w-10 sm:w-12"
            />
            {/* Mismo ancho para todas las cartas: los nombres quedan alineados. */}
            <span className="flex w-12 shrink-0 justify-center">
              <DeckArt deck={p} size={first ? 'md' : 'sm'} />
            </span>
            <div className="min-w-0 flex-1">
              <p className={first ? 'font-cond text-lg font-semibold' : ''}>
                {p.archetype ? (
                  <Link to={`/arquetipos/${p.archetype.slug}`} className="link">
                    {name}
                  </Link>
                ) : (
                  <>
                    {name}{' '}
                    <span className="rounded-sm border border-linea-2 px-1.5 align-[1px] font-sans text-xs font-normal text-tinta-2">
                      rogue
                    </span>
                  </>
                )}
              </p>
              <p className="truncate text-sm text-tinta-3">{p.player_name || 'Jugador sin nombre'}</p>
            </div>
            {p.decklist_url && (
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
        )
      })}
    </ol>
  )
}
