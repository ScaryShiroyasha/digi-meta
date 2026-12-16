/**
 * Un torneo con su top 4 a la vista (la idea de las tarjetas de la v1).
 * Se usa en Inicio; el listado completo usa la tabla, que es más densa.
 */
import { Link } from 'react-router'
import type { TournamentListItem } from '@/api/types'
import { DeckName } from '@/components/deck/DeckName'
import { EditionTag } from '@/components/deck/EditionTag'
import { RankNumeral } from '@/components/deck/RankNumeral'
import { cardClass } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/States'
import { formatDay } from '@/lib/dates'
import { EVENT_TYPE_LABELS, plural } from '@/lib/labels'

export function TournamentCard({ tournament: t }: { tournament: TournamentListItem }) {
  return (
    <article className={`flex flex-col overflow-hidden ${cardClass}`}>
      <header className="flex items-start justify-between gap-3 border-b border-linea bg-panel-2 px-4 py-3">
        <div className="min-w-0">
          <h3 className="truncate font-sans text-base font-semibold">
            <Link to={`/torneos/${t.id}`} className="link">
              {t.store.name}
            </Link>
          </h3>
          <p className="mt-0.5 truncate text-xs text-tinta-3">
            <time dateTime={t.date}>{formatDay(t.date)}</time>, {EVENT_TYPE_LABELS[t.event_type]},{' '}
            {plural(t.participants, 'jugador', 'jugadores')}
          </p>
        </div>
        <EditionTag edition={t.edition} className="shrink-0" />
      </header>
      <ol className="flex flex-col gap-2.5 px-4 py-3.5">
        {t.top4.map((p) => (
          <li key={p.position} className="flex items-center gap-3">
            <RankNumeral position={p.position} size="sm" className="w-5" />
            <DeckName deck={p} size="sm" art className="min-w-0 flex-1" />
            {p.player_name && (
              <span className="hidden max-w-[9rem] shrink-0 truncate text-xs text-tinta-3 sm:inline">
                {p.player_name}
              </span>
            )}
          </li>
        ))}
      </ol>
      {t.top_size > 4 && (
        <Link
          to={`/torneos/${t.id}`}
          className="link mt-auto border-t border-linea px-4 py-2.5 text-xs text-tinta-2"
        >
          Ver el top {t.top_size} completo
        </Link>
      )}
    </article>
  )
}

export function TournamentCardSkeleton() {
  return (
    <div className={`p-4 ${cardClass}`} aria-hidden>
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="mt-2 h-3 w-1/2" />
      <div className="mt-5 flex flex-col gap-3">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-7 w-full" />
        ))}
      </div>
    </div>
  )
}
