/**
 * Inicio: responde de inmediato "¿qué está ganando?" y muestra lo último
 * que se jugó. Todo lo demás está a un clic.
 */
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { queries } from '@/api/queries'
import { PresenceBar } from '@/components/charts/PresenceBar'
import { DeckName } from '@/components/deck/DeckName'
import { RankNumeral } from '@/components/deck/RankNumeral'
import { TopCut } from '@/components/tournaments/TopCut'
import {
  TournamentTable,
  TournamentTableSkeleton,
} from '@/components/tournaments/TournamentTable'
import { ButtonLink } from '@/components/ui/Button'
import { ErrorState, Skeleton } from '@/components/ui/States'
import { addDays, formatDay, todayISO } from '@/lib/dates'
import { FORMAT_LABELS, formatPercent, plural } from '@/lib/labels'

const LADDER_DAYS = 90
const LADDER_SIZE = 5

export function HomePage() {
  return (
    <div className="flex flex-col gap-16">
      <section aria-labelledby="ganando" className="grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
        <MetaLadder />
        <LatestTournament />
      </section>
      <RecentTournaments />
      <ReportInvite />
    </div>
  )
}

function MetaLadder() {
  const filters = { date_from: addDays(todayISO(), -LADDER_DAYS) }
  const meta = useQuery(queries.metaStats(filters))
  const rows = meta.data?.rows.slice(0, LADDER_SIZE) ?? []
  const max = rows[0]?.presence ?? 0

  return (
    <div>
      <h1 id="ganando" className="text-3xl sm:text-[2.75rem] sm:leading-[1.05]">
        Los mazos que están llegando al top
      </h1>
      <p className="mt-3 max-w-xl text-tinta-2">
        {meta.data ? (
          <>
            Últimos {LADDER_DAYS} días, a partir de {plural(meta.data.tournaments, 'torneo')}{' '}
            reportados por la comunidad.
          </>
        ) : (
          <>Últimos {LADDER_DAYS} días de torneos reportados por la comunidad.</>
        )}
      </p>

      {meta.isError ? (
        <div className="mt-8">
          <ErrorState error={meta.error} onRetry={() => meta.refetch()} />
        </div>
      ) : (
        <ol className="mt-8 divide-y divide-linea border-y border-linea" aria-busy={meta.isPending}>
          {meta.isPending
            ? Array.from({ length: LADDER_SIZE }, (_, i) => (
                <li key={i} className="flex items-center gap-4 py-4">
                  <Skeleton className="h-7 w-9" />
                  <Skeleton className="h-5 flex-1" />
                  <Skeleton className="h-5 w-24" />
                </li>
              ))
            : rows.map((row, index) => (
                <li
                  key={row.archetype.id}
                  className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-2 py-4 sm:grid-cols-[auto_1fr_9rem_5rem]"
                >
                  <RankNumeral position={index + 1} size={index === 0 ? 'lg' : 'md'} className="w-11" />
                  <DeckName deck={{ archetype: row.archetype, rogue_name: '' }} size="lg" />
                  <div className="col-span-2 col-start-2 sm:col-span-1 sm:col-start-3 sm:row-start-1">
                    <PresenceBar value={row.presence} max={max} />
                  </div>
                  <p className="row-start-1 col-start-3 text-right sm:col-start-4">
                    <span className="font-cond text-lg font-semibold">
                      {formatPercent(row.presence)}
                    </span>
                    <span className="block text-xs text-tinta-3">
                      {plural(row.wins, 'victoria')}
                    </span>
                  </p>
                </li>
              ))}
        </ol>
      )}

      <p className="mt-4 text-sm text-tinta-3">
        Presencia en top: de todos los puestos de top reportados, qué parte ocupó cada mazo.{' '}
        <Link to="/meta" className="link text-tinta-2">
          Ver el meta completo
        </Link>
      </p>
    </div>
  )
}

function LatestTournament() {
  const list = useQuery(queries.tournaments({}))
  const latestId = list.data?.results[0]?.id
  const detail = useQuery({
    ...queries.tournament(latestId ?? 0),
    // Consulta dependiente: espera a saber cuál es el último torneo.
    enabled: latestId !== undefined,
  })

  return (
    <aside aria-labelledby="ultimo" className="self-start rounded-lg border border-linea bg-panel p-5 sm:p-6">
      <h2 id="ultimo" className="text-sm font-medium text-tinta-3">
        Último torneo aprobado
      </h2>
      {list.isError || detail.isError ? (
        <div className="mt-4">
          <ErrorState error={list.error ?? detail.error} />
        </div>
      ) : !detail.data ? (
        <div className="mt-4 flex flex-col gap-3" aria-busy>
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </div>
      ) : (
        <>
          <p className="mt-2 font-cond text-xl font-semibold">{detail.data.store.name}</p>
          <p className="mt-1 text-sm text-tinta-2">
            {formatDay(detail.data.date)}, {FORMAT_LABELS[detail.data.format]},{' '}
            {plural(detail.data.participants, 'jugador', 'jugadores')}
          </p>
          <div className="mt-4">
            <TopCut placements={detail.data.placements.slice(0, 4)} compact />
          </div>
          <Link to={`/torneos/${detail.data.id}`} className="link mt-4 inline-block text-sm">
            Ver el top {detail.data.top_size} completo
          </Link>
        </>
      )}
    </aside>
  )
}

function RecentTournaments() {
  const list = useQuery(queries.tournaments({}))
  return (
    <section aria-labelledby="recientes">
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2 id="recientes" className="text-xl">
          Torneos recientes
        </h2>
        <Link to="/torneos" className="link text-sm text-tinta-2">
          Ver todos
        </Link>
      </div>
      {list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : list.isPending ? (
        <TournamentTableSkeleton />
      ) : (
        <TournamentTable caption="Torneos recientes" tournaments={list.data.results.slice(0, 6)} />
      )}
    </section>
  )
}

function ReportInvite() {
  return (
    <section
      aria-labelledby="reportar"
      className="flex flex-col gap-4 border-t border-linea pt-10 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="max-w-xl">
        <h2 id="reportar" className="text-xl">
          ¿Jugaste o organizaste un torneo?
        </h2>
        <p className="mt-1 text-tinta-2">
          Si tienes cuenta de reportero, sube el top. Se publica cuando un moderador lo aprueba.
        </p>
      </div>
      <ButtonLink to="/reportar" variant="secondary">
        Reportar un torneo
      </ButtonLink>
    </section>
  )
}
