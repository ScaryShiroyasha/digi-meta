/**
 * Inicio: responde de inmediato "¿qué está ganando en el formato actual?",
 * qué cambió respecto de la edición anterior y qué se jugó últimamente.
 */
import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { Link } from 'react-router'
import { queries } from '@/api/queries'
import type { Edition } from '@/api/types'
import { PresenceBar } from '@/components/charts/PresenceBar'
import { DeckName } from '@/components/deck/DeckName'
import { RankNumeral } from '@/components/deck/RankNumeral'
import { useEditionScope } from '@/components/filters/useEditionScope'
import { TournamentCard, TournamentCardSkeleton } from '@/components/tournaments/TournamentCard'
import { ButtonLink } from '@/components/ui/Button'
import { cardClass } from '@/components/ui/Card'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States'
import { FEW_TOURNAMENTS, compareMeta } from '@/lib/compare'
import type { CompareRow } from '@/lib/compare'
import { formatDay } from '@/lib/dates'
import { previousEdition } from '@/lib/editions'
import { formatPercent, formatPoints, plural } from '@/lib/labels'

const LADDER_SIZE = 5

export function HomePage() {
  const scope = useEditionScope('current')

  return (
    <div className="flex flex-col gap-16">
      {!scope.ready ? (
        scope.error ? (
          <ErrorState error={scope.error} />
        ) : (
          <HeroSkeleton />
        )
      ) : !scope.current ? (
        <EmptyState title="Todavía no hay ediciones cargadas." />
      ) : (
        <section
          aria-labelledby="ganando"
          className="grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-14"
        >
          <MetaLadder edition={scope.current} upcoming={scope.upcoming} />
          <EditionChanges
            edition={scope.current}
            previous={previousEdition(scope.released, scope.current)}
          />
        </section>
      )}
      <RecentTournaments />
      <ReportInvite />
    </div>
  )
}

function MetaLadder({ edition, upcoming }: { edition: Edition; upcoming: Edition | null }) {
  const meta = useQuery(queries.metaStats({ edition: edition.slug }))
  const rows = meta.data?.rows.slice(0, LADDER_SIZE) ?? []
  const max = rows[0]?.presence ?? 0

  return (
    <div>
      <h1 id="ganando" className="text-3xl sm:text-[2.75rem] sm:leading-[1.05]">
        Los mazos que llegan al top en {edition.code}
      </h1>
      <p className="mt-3 max-w-xl text-tinta-2">
        Formato {edition.code} {edition.name}, vigente desde el {formatDay(edition.release_date)}
        {meta.data && <>: {plural(meta.data.tournaments, 'torneo')} reportados por la comunidad</>}.
      </p>

      {meta.isError ? (
        <div className="mt-8">
          <ErrorState error={meta.error} onRetry={() => meta.refetch()} />
        </div>
      ) : meta.data && meta.data.tournaments === 0 ? (
        <div className="mt-8">
          <EmptyState title={`Todavía no hay torneos aprobados en ${edition.code}.`}>
            Cuando se aprueben los primeros reportes, aquí aparecerán los mazos que más llegan al top.
          </EmptyState>
        </div>
      ) : (
        <ol
          className={`mt-8 divide-y divide-linea px-4 sm:px-6 ${cardClass}`}
          aria-busy={meta.isPending}
        >
          {meta.isPending
            ? Array.from({ length: LADDER_SIZE }, (_, i) => (
                <li key={i} className="flex items-center gap-4 py-4">
                  <Skeleton className="h-8 w-9" />
                  <Skeleton className="size-12" />
                  <Skeleton className="h-5 flex-1" />
                </li>
              ))
            : rows.map((row, index) => (
                <li
                  key={row.archetype.id}
                  className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-2 py-3.5 sm:grid-cols-[auto_1fr_8rem_5rem]"
                >
                  <RankNumeral position={index + 1} size={index === 0 ? 'lg' : 'md'} className="w-8 sm:w-11" />
                  <DeckName deck={{ archetype: row.archetype, rogue_name: '' }} size="lg" art />
                  <div className="col-span-2 col-start-2 sm:col-span-1 sm:col-start-3 sm:row-start-1">
                    <PresenceBar value={row.presence} max={max} />
                  </div>
                  <p className="col-start-3 row-start-1 text-right sm:col-start-4">
                    <span className="font-cond text-lg font-semibold">
                      {formatPercent(row.presence)}
                    </span>
                    <span className="block text-xs text-tinta-3">{plural(row.wins, 'victoria')}</span>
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
      {upcoming && (
        <p className="mt-2 text-sm text-tinta-3">
          Próxima edición: {upcoming.code} {upcoming.name}, desde el{' '}
          {formatDay(upcoming.release_date)}.
        </p>
      )}
    </div>
  )
}

/** "Qué cambió con BT-26": lo que más subió y lo que más bajó respecto de la edición anterior. */
function EditionChanges({ edition, previous }: { edition: Edition; previous: Edition | null }) {
  const after = useQuery(queries.metaStats({ edition: edition.slug }))
  const before = useQuery({
    ...queries.metaStats({ edition: previous?.slug }),
    enabled: previous !== null,
  })

  if (!previous) return null

  const rows = after.data && before.data ? compareMeta(before.data, after.data) : []
  const up = rows
    .filter((r) => r.movement === 'entered' || r.movement === 'rose')
    .sort((a, b) => b.delta - a.delta)
    .slice(0, 3)
  const down = rows
    .filter((r) => r.movement === 'dropped' || r.movement === 'fell')
    .sort((a, b) => a.delta - b.delta)
    .slice(0, 3)

  return (
    <aside aria-labelledby="cambios" className={`self-start p-5 sm:p-6 ${cardClass}`}>
      <h2 id="cambios" className="text-xl">
        Qué cambió con {edition.code}
      </h2>
      <p className="mt-1 text-sm text-tinta-2">Presencia en top respecto de {previous.code}.</p>

      {after.isError || before.isError ? (
        <div className="mt-4">
          <ErrorState error={after.error ?? before.error} />
        </div>
      ) : !after.data || !before.data ? (
        <div className="mt-5 flex flex-col gap-3" aria-busy>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-7 w-full" />
          ))}
        </div>
      ) : (
        <>
          <ChangeList title="Suben" rows={up} empty="Ningún mazo subió con fuerza." />
          <ChangeList title="Bajan" rows={down} empty="Ningún mazo bajó con fuerza." />
          {after.data.tournaments < FEW_TOURNAMENTS && (
            <p className="mt-4 text-xs text-tinta-3">
              {edition.code} lleva {plural(after.data.tournaments, 'torneo')}: estos cambios todavía
              pueden moverse bastante.
            </p>
          )}
        </>
      )}

      <Link
        to={`/meta/comparar?desde=${previous.slug}&hasta=${edition.slug}`}
        className="link mt-5 inline-block text-sm"
      >
        Comparar {previous.code} y {edition.code} en detalle
      </Link>
    </aside>
  )
}

function ChangeList({ title, rows, empty }: { title: string; rows: CompareRow[]; empty: string }) {
  return (
    <div className="mt-5">
      <h3 className="font-sans text-sm font-medium text-tinta-3">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-tinta-3">{empty}</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2.5">
          {rows.map((row) => (
            <li key={row.archetype.id} className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2">
                <DeckName deck={{ archetype: row.archetype, rogue_name: '' }} size="sm" art />
                {row.isNew && row.movement === 'entered' && (
                  <span className="shrink-0 rounded-sm bg-acento px-1.5 text-xs font-semibold text-noche">
                    nuevo
                  </span>
                )}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 text-sm tabular-nums">
                {row.delta >= 0 ? (
                  <ArrowUp aria-hidden className="size-3.5 text-tinta-2" />
                ) : (
                  <ArrowDown aria-hidden className="size-3.5 text-tinta-2" />
                )}
                {formatPoints(row.delta)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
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
          Ver todos los torneos
        </Link>
      </div>
      {list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.isPending
            ? Array.from({ length: 6 }, (_, i) => <TournamentCardSkeleton key={i} />)
            : list.data.results
                .slice(0, 6)
                .map((t) => <TournamentCard key={t.id} tournament={t} />)}
        </div>
      )}
    </section>
  )
}

function ReportInvite() {
  return (
    <section
      aria-labelledby="reportar"
      className={`flex flex-col gap-4 border-l-4 border-l-acento p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 ${cardClass}`}
    >
      <div className="max-w-xl">
        <h2 id="reportar" className="text-xl">
          ¿Jugaste o organizaste un torneo?
        </h2>
        <p className="mt-1 text-tinta-2">
          Si tienes cuenta de reportero, sube el top. Se publica cuando un moderador lo aprueba.
        </p>
      </div>
      <ButtonLink to="/reportar">Reportar un torneo</ButtonLink>
    </section>
  )
}

function HeroSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy aria-label="Cargando">
      <Skeleton className="h-12 w-2/3" />
      <Skeleton className="h-5 w-1/2" />
      <Skeleton className="mt-6 h-72 w-full lg:w-3/5" />
    </div>
  )
}
