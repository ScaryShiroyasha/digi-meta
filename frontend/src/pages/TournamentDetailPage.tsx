/**
 * Detalle de un torneo: datos generales y el top completo.
 */
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { queries } from '@/api/queries'
import { ApiError } from '@/api/types'
import { TopCut } from '@/components/tournaments/TopCut'
import { TournamentShare } from '@/components/tournaments/TournamentShare'
import { cardClass } from '@/components/ui/Card'
import { ErrorState, Skeleton } from '@/components/ui/States'
import { formatLongDay } from '@/lib/dates'
import { EVENT_TYPE_LABELS, formatInt } from '@/lib/labels'

export function TournamentDetailPage() {
  const { id } = useParams()
  const tournamentId = Number(id)
  const valid = Number.isInteger(tournamentId) && tournamentId > 0
  const tournament = useQuery({ ...queries.tournament(tournamentId), enabled: valid })

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/torneos" className="link inline-flex items-center gap-1.5 text-sm text-tinta-2">
        <ArrowLeft aria-hidden className="size-4" />
        Torneos
      </Link>

      {!valid ? (
        <div className="mt-6">
          <ErrorState error={new ApiError(404, 'Id inválido.')} />
        </div>
      ) : tournament.isError ? (
        <div className="mt-6">
          <ErrorState error={tournament.error} onRetry={() => tournament.refetch()} />
        </div>
      ) : tournament.isPending ? (
        <div className="mt-6 flex flex-col gap-4" aria-busy>
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="mt-6 h-80 w-full" />
        </div>
      ) : (
        <>
          <header className="mt-6 pb-8">
            <h1 className="text-2xl sm:text-3xl">{tournament.data.store.name}</h1>
            <p className="mt-2 text-tinta-2 first-letter:uppercase">
              <time dateTime={tournament.data.date}>{formatLongDay(tournament.data.date)}</time>,{' '}
              {tournament.data.store.city}, {tournament.data.country.name}
            </p>
            <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-linea bg-linea shadow-caja sm:grid-cols-4">
              {[
                ['Edición', `${tournament.data.edition.code} ${tournament.data.edition.name}`],
                ['Tipo de torneo', EVENT_TYPE_LABELS[tournament.data.event_type]],
                ['Jugadores', formatInt(tournament.data.participants)],
                ['Top', `Top ${tournament.data.top_size}`],
              ].map(([label, value]) => (
                <div key={label} className="bg-panel px-4 py-3">
                  <dt className="text-xs text-tinta-3">{label}</dt>
                  <dd className="mt-0.5 font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </header>

          {/* Con top 4 la torta no aporta: la lista ya se lee de un vistazo. */}
          {tournament.data.top_size >= 8 && (
            <div className="mb-8">
              <TournamentShare placements={tournament.data.placements} />
            </div>
          )}

          <section aria-labelledby="top" className={`px-5 pt-5 pb-1 sm:px-6 sm:pt-6 ${cardClass}`}>
            <h2 id="top" className="text-xl">
              Top {tournament.data.top_size}
            </h2>
            <div className="mt-2">
              <TopCut placements={tournament.data.placements} />
            </div>
          </section>
        </>
      )}
    </div>
  )
}
