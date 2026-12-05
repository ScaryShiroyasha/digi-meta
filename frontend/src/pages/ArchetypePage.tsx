/**
 * Ficha de un arquetipo: cuánto llega al top en una edición, cómo le va una
 * vez ahí, su evolución edición a edición y sus resultados recientes. Usa
 * los mismos filtros que el dashboard (vienen en la URL al hacer clic desde /meta).
 */
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router'
import { queries } from '@/api/queries'
import type { ArchetypeStats, Edition } from '@/api/types'
import { CountBars } from '@/components/charts/CountBars'
import { TrendChart } from '@/components/charts/TrendChart'
import { DeckArt } from '@/components/deck/DeckArt'
import { EditionTag } from '@/components/deck/EditionTag'
import { RankNumeral } from '@/components/deck/RankNumeral'
import {
  ClearFilters,
  EditionFilter,
  FormatFilter,
  MonthFilter,
  StoreFilter,
} from '@/components/filters/Filters'
import { useEditionScope } from '@/components/filters/useEditionScope'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States'
import { editionChartPoints, niceMax } from '@/lib/chart'
import { formatDay, formatMonthYear, todayISO } from '@/lib/dates'
import { readStatsFilters } from '@/lib/filters'
import { isMonth, monthsOf } from '@/lib/months'
import { COLOR_LABELS, FORMAT_LABELS, colorCategory, formatInt, formatPercent } from '@/lib/labels'

export default function ArchetypePage() {
  const scope = useEditionScope('current')
  if (!scope.ready) {
    return scope.error ? <ErrorState error={scope.error} /> : <ArchetypeSkeleton />
  }
  return <ArchetypeView released={scope.released} current={scope.current} selected={scope.selected} />
}

function ArchetypeView({
  released,
  current,
  selected,
}: {
  released: Edition[]
  current: Edition | null
  selected: Edition | null
}) {
  const { slug = '' } = useParams()
  const [params] = useSearchParams()
  const months = monthsOf(selected, released, todayISO())
  const monthParam = params.get('mes')
  const month = isMonth(monthParam) && months.includes(monthParam) ? monthParam : undefined
  const stats = useQuery(
    queries.archetypeStats(slug, readStatsFilters(params, selected?.slug, month)),
  )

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
        <div className="mt-6">
          <ArchetypeSkeleton />
        </div>
      ) : (
        <div className={`transition-opacity ${stats.isPlaceholderData ? 'opacity-60' : ''}`}>
          <header className="mt-6 flex items-end gap-5 pb-8">
            <DeckArt deck={{ archetype: stats.data.archetype, rogue_name: '' }} size="lg" />
            <div className="min-w-0 pb-1">
              <h1 className="text-2xl sm:text-3xl">{stats.data.archetype.name}</h1>
              <p className="mt-1 text-tinta-2">
                {colorCategory(stats.data.archetype.colors.length)}:{' '}
                {stats.data.archetype.colors.map((c) => COLOR_LABELS[c]).join(', ')}
              </p>
              {stats.data.archetype.key_card && (
                <p className="mt-0.5 text-sm text-tinta-3">
                  Carta clave: {stats.data.archetype.key_card}
                </p>
              )}
            </div>
          </header>

          <div
            role="search"
            aria-label="Filtrar estadísticas del arquetipo"
            className="mb-8 flex flex-wrap items-end gap-x-4 gap-y-3"
          >
            <div className="w-60 max-w-full">
              <EditionFilter released={released} selected={selected} />
            </div>
            <div className="w-52 max-w-full">
              <MonthFilter
                months={months}
                allLabel={selected ? 'Toda la edición' : 'Todos los meses'}
              />
            </div>
            <div className="w-48 max-w-full">
              <FormatFilter />
            </div>
            <div className="w-60 max-w-full">
              <StoreFilter />
            </div>
            <ClearFilters keys={['mes', 'tipo', 'tienda']} />
          </div>

          <ArchetypeBody
            data={stats.data}
            released={released}
            current={current}
            selected={selected}
            month={month}
          />
        </div>
      )}
    </>
  )
}

function ArchetypeBody({
  data,
  released,
  current,
  selected,
  month,
}: {
  data: ArchetypeStats
  released: Edition[]
  current: Edition | null
  selected: Edition | null
  month?: string
}) {
  const points = editionChartPoints(data.by_edition, released, current)
  const yMax = niceMax(Math.max(...points.map((p) => p.presence), 0))
  const scopeLabel = month
    ? ` en ${formatMonthYear(month)}`
    : selected
      ? ` en ${selected.code}`
      : ''
  const facts: [string, string][] = [
    [`Presencia en top${scopeLabel}`, formatPercent(data.presence)],
    ['Puestos de top', formatInt(data.appearances)],
    ['Victorias', formatInt(data.wins)],
    ['Conversión a victoria', formatPercent(data.conversion)],
  ]

  return (
    <div className="flex flex-col gap-12">
      {data.appearances === 0 ? (
        <EmptyState title={`${data.archetype.name} no llegó a ningún top${scopeLabel}.`}>
          Prueba con otra edición o quita los filtros de tipo de torneo y tienda.
        </EmptyState>
      ) : (
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-linea bg-linea lg:grid-cols-4">
          {facts.map(([label, value]) => (
            <div key={label} className="bg-panel px-4 py-4 sm:px-5">
              <dt className="text-sm text-tinta-2">{label}</dt>
              <dd className="mt-1 font-cond text-2xl font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-14">
        <section aria-labelledby="evolucion">
          <h2 id="evolucion" className="text-xl">
            Evolución por edición
          </h2>
          <p className="mt-1 text-sm text-tinta-2">
            Qué parte de los puestos de top ocupó en cada edición. El punto hueco es la edición en
            curso.
          </p>
          <div className="mt-4">
            {points.length < 2 ? (
              <p className="text-sm text-tinta-3">
                Hay datos de una sola edición: la evolución aparece cuando haya al menos dos.
              </p>
            ) : (
              <TrendChart points={points} yMax={yMax} />
            )}
          </div>
        </section>

        {data.appearances > 0 && (
          <section aria-labelledby="posiciones">
            <h2 id="posiciones" className="text-xl">
              Resultados por posición
            </h2>
            <p className="mt-1 text-sm text-tinta-2">
              Mejor resultado{scopeLabel}: {data.best_finish ? `${data.best_finish}° lugar` : 'sin top'}.
            </p>
            <div className="mt-5">
              <CountBars rows={data.finishes.map((f) => ({ label: f.bucket, count: f.count }))} />
            </div>
          </section>
        )}
      </div>

      {data.recent.length > 0 && (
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
                <div className="flex items-center gap-4">
                  <EditionTag edition={result.tournament.edition} className="hidden sm:inline-block" />
                  {/* Ancho fijo: las etiquetas de edición quedan alineadas haya o no decklist. */}
                  <span className="w-20 text-right">
                    {result.decklist_url && (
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
                    )}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}

function ArchetypeSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy>
      <div className="flex items-end gap-5">
        <Skeleton className="h-32 w-24" />
        <div className="flex flex-1 flex-col gap-3">
          <Skeleton className="h-10 w-72 max-w-full" />
          <Skeleton className="h-5 w-48" />
        </div>
      </div>
      <Skeleton className="mt-6 h-24 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  )
}
