/**
 * Ficha de un arquetipo: cuánto llega al top, cómo le va una vez ahí, su
 * evolución mensual y sus resultados recientes. Usa los mismos filtros que
 * el dashboard (vienen en la URL al hacer clic desde /meta).
 */
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router'
import { queries } from '@/api/queries'
import type { ArchetypeStats } from '@/api/types'
import { CountBars } from '@/components/charts/CountBars'
import { TrendChart } from '@/components/charts/TrendChart'
import { ColorSpine } from '@/components/deck/ColorSpine'
import { RankNumeral } from '@/components/deck/RankNumeral'
import { ClearFilters, FormatFilter, PeriodFilter, StoreFilter } from '@/components/filters/Filters'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States'
import { formatDay, todayISO } from '@/lib/dates'
import { completeMonths, niceMax } from '@/lib/chart'
import { readStatsFilters } from '@/lib/filters'
import { COLOR_LABELS, FORMAT_LABELS, colorCategory, formatInt, formatPercent } from '@/lib/labels'

export default function ArchetypePage() {
  const { slug = '' } = useParams()
  const [params] = useSearchParams()
  const filters = readStatsFilters(params, todayISO())
  const stats = useQuery(queries.archetypeStats(slug, filters))

  // El link de vuelta conserva los filtros: vuelves al dashboard como lo dejaste.
  const backSearch = params.toString() ? `?${params.toString()}` : ''

  return (
    <>
      <Link to={`/meta${backSearch}`} className="link inline-flex items-center gap-1.5 text-sm text-tinta-2">
        <ArrowLeft aria-hidden className="size-4" />
        Meta
      </Link>

      {stats.isError ? (
        <div className="mt-6">
          <ErrorState error={stats.error} onRetry={() => stats.refetch()} />
        </div>
      ) : !stats.data ? (
        <div className="mt-6 flex flex-col gap-4" aria-busy>
          <Skeleton className="h-12 w-80 max-w-full" />
          <Skeleton className="h-5 w-56" />
          <Skeleton className="mt-6 h-24 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <div className={`transition-opacity ${stats.isPlaceholderData ? 'opacity-60' : ''}`}>
          <header className="mt-6 flex items-stretch gap-4 pb-8">
            <ColorSpine colors={stats.data.archetype.colors} className="w-3 sm:w-3.5" />
            <div>
              <h1 className="text-2xl sm:text-3xl">{stats.data.archetype.name}</h1>
              <p className="mt-1 text-tinta-2">
                {colorCategory(stats.data.archetype.colors.length)}:{' '}
                {stats.data.archetype.colors.map((c) => COLOR_LABELS[c]).join(', ')}
              </p>
            </div>
          </header>

          <div
            role="search"
            aria-label="Filtrar estadísticas del arquetipo"
            className="mb-8 flex flex-wrap items-end gap-x-4 gap-y-3"
          >
            <div className="flex flex-col gap-1">
              <span className="text-xs text-tinta-3" aria-hidden>
                Período
              </span>
              <PeriodFilter />
            </div>
            <div className="w-44">
              <FormatFilter />
            </div>
            <div className="w-60 max-w-full">
              <StoreFilter />
            </div>
            <ClearFilters keys={['formato', 'tienda']} />
          </div>

          {stats.data.appearances === 0 ? (
            <EmptyState title={`${stats.data.archetype.name} no llegó a ningún top en este período.`}>
              Prueba con un período más largo o quita los filtros de formato y tienda.
            </EmptyState>
          ) : (
            <ArchetypeBody data={stats.data} />
          )}
        </div>
      )}
    </>
  )
}

function ArchetypeBody({ data }: { data: ArchetypeStats }) {
  const monthly = completeMonths(data.monthly, todayISO())
  const yMax = niceMax(Math.max(...monthly.map((p) => p.presence), 0))
  const facts: [string, string][] = [
    ['Presencia en top', formatPercent(data.presence)],
    ['Puestos de top', formatInt(data.appearances)],
    ['Victorias', formatInt(data.wins)],
    ['Conversión a victoria', formatPercent(data.conversion)],
  ]

  return (
    <div className="flex flex-col gap-12">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-linea bg-linea lg:grid-cols-4">
        {facts.map(([label, value]) => (
          <div key={label} className="bg-panel px-4 py-4 sm:px-5">
            <dt className="text-sm text-tinta-2">{label}</dt>
            <dd className="mt-1 font-cond text-2xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-14">
        <section aria-labelledby="mensual">
          <h2 id="mensual" className="text-xl">
            Presencia mensual
          </h2>
          <p className="mt-1 text-sm text-tinta-2">
            Qué parte de los puestos de top ocupó cada mes. El mes en curso se agrega cuando termina.
          </p>
          <div className="mt-4">
            {monthly.length < 2 ? (
              <p className="text-sm text-tinta-3">
                El período elegido abarca un solo mes: elige uno más largo para ver la evolución.
              </p>
            ) : (
              <TrendChart points={monthly} yMax={yMax} />
            )}
          </div>
        </section>

        <section aria-labelledby="posiciones">
          <h2 id="posiciones" className="text-xl">
            Resultados por posición
          </h2>
          <p className="mt-1 text-sm text-tinta-2">
            Mejor resultado: {data.best_finish ? `${data.best_finish}° lugar` : 'sin top'}.
          </p>
          <div className="mt-5">
            <CountBars rows={data.finishes.map((f) => ({ label: f.bucket, count: f.count }))} />
          </div>
        </section>
      </div>

      <section aria-labelledby="recientes">
        <h2 id="recientes" className="text-xl">
          Resultados recientes
        </h2>
        <ol className="mt-4 divide-y divide-linea border-y border-linea">
          {data.recent.map((result) => (
            <li
              key={`${result.tournament.id}-${result.position}`}
              className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 py-3"
            >
              <RankNumeral position={result.position} size="sm" className="w-8" />
              <div className="min-w-0">
                <Link to={`/torneos/${result.tournament.id}`} className="link font-medium">
                  {result.tournament.store.name}
                </Link>
                <p className="truncate text-sm text-tinta-3">
                  <time dateTime={result.tournament.date}>{formatDay(result.tournament.date)}</time>,{' '}
                  {FORMAT_LABELS[result.tournament.format]}, top {result.tournament.top_size}
                  {result.player_name && `, ${result.player_name}`}
                </p>
              </div>
              {result.decklist_url ? (
                <a
                  href={result.decklist_url}
                  target="_blank"
                  rel="noreferrer"
                  className="link inline-flex items-center gap-1 text-sm text-tinta-2"
                >
                  Decklist
                  <ExternalLink aria-hidden className="size-3.5" />
                  <span className="sr-only">(se abre en otra pestaña)</span>
                </a>
              ) : (
                <span />
              )}
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

