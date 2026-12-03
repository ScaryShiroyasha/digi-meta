/**
 * Dashboard del meta (PLAN.md §7). Tres preguntas, en este orden:
 *  1. ¿Qué mazos llegan al top y cuáles lo convierten en victoria?
 *  2. ¿Cómo se movió eso mes a mes?
 *  3. ¿Qué colores dominan?
 *
 * Una sola fila de filtros arriba afecta a todo lo de abajo.
 */
import { useQuery } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'
import { ChevronDown, Info } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { queries } from '@/api/queries'
import type { MetaStats, TrendStats } from '@/api/types'
import { ColorBars } from '@/components/charts/ColorBars'
import { PresenceBar } from '@/components/charts/PresenceBar'
import { TrendChart } from '@/components/charts/TrendChart'
import { DeckName } from '@/components/deck/DeckName'
import { ClearFilters, FormatFilter, PeriodFilter, StoreFilter } from '@/components/filters/Filters'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States'
import { formatMonthShort, formatMonthYear, todayISO } from '@/lib/dates'
import { completeMonthList, completeMonths, niceMax } from '@/lib/chart'
import { readStatsFilters } from '@/lib/filters'
import { formatInt, formatPercent, plural } from '@/lib/labels'

const VISIBLE_ROWS = 10

export default function MetaPage() {
  const [params] = useSearchParams()
  const filters = readStatsFilters(params, todayISO())
  const meta = useQuery(queries.metaStats(filters))
  const trend = useQuery(queries.trendStats(filters))
  const colors = useQuery(queries.colorStats(filters))

  return (
    <>
      <PageHeader
        title="Meta"
        description="Qué mazos llegan al top de los torneos reportados y cuáles convierten ese top en victorias."
      />

      <div
        role="search"
        aria-label="Filtrar estadísticas"
        className="mb-10 flex flex-wrap items-end gap-x-4 gap-y-3 border-b border-linea pb-6"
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
        {meta.data && (
          <p className="w-full text-sm text-tinta-2 lg:ml-auto lg:w-auto lg:pb-2.5" aria-live="polite">
            {plural(meta.data.tournaments, 'torneo')}, {plural(meta.data.total_slots, 'puesto')} de top
          </p>
        )}
      </div>

      {meta.isError ? (
        <ErrorState error={meta.error} onRetry={() => meta.refetch()} />
      ) : meta.isPending ? (
        <DashboardSkeleton />
      ) : meta.data.tournaments === 0 ? (
        <EmptyState title="No hay torneos aprobados con estos filtros.">
          Prueba con un período más largo o quita el filtro de formato o tienda.
        </EmptyState>
      ) : (
        <div
          className={`flex flex-col gap-14 transition-opacity ${meta.isPlaceholderData ? 'opacity-60' : ''}`}
        >
          <PresenceSection data={meta.data} />
          <TrendSection query={trend} />
          <section aria-labelledby="colores" className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:gap-14">
            <div>
              <h2 id="colores" className="text-xl">
                Presencia por color
              </h2>
              <p className="mt-2 max-w-prose text-sm text-tinta-2">
                Un mazo de dos colores cuenta para ambos, así que la suma pasa de 100%. Los
                mazos de 3 o más colores van juntos en Multicolor.
                {colors.data && colors.data.rogue_slots > 0 && (
                  <>
                    {' '}
                    Quedan fuera {plural(colors.data.rogue_slots, 'puesto')} de decks rogue, que no
                    tienen colores registrados.
                  </>
                )}
              </p>
            </div>
            {colors.isError ? (
              <ErrorState error={colors.error} onRetry={() => colors.refetch()} />
            ) : colors.data ? (
              <ColorBars rows={colors.data.rows} />
            ) : (
              <Skeleton className="h-64" />
            )}
          </section>
        </div>
      )}
    </>
  )
}

function PresenceSection({ data }: { data: MetaStats }) {
  const [expanded, setExpanded] = useState(false)
  const { search } = useLocation()
  const rows = expanded ? data.rows : data.rows.slice(0, VISIBLE_ROWS)
  const max = data.rows[0]?.presence ?? 0
  const hidden = data.rows.length - VISIBLE_ROWS

  const th = 'px-3 py-2.5 text-xs font-medium text-tinta-3 first:pl-4 last:pr-4'
  const td = 'px-3 py-3 first:pl-4 last:pr-4'

  return (
    <section aria-labelledby="presencia">
      <h2 id="presencia" className="text-xl">
        Presencia en top por arquetipo
      </h2>
      <p className="mt-2 max-w-prose text-sm text-tinta-2">
        Presencia: qué parte de los puestos de top ocupó cada mazo. Conversión: de las veces que
        llegó al top, cuántas ganó el torneo.
      </p>

      <div className="mt-5 overflow-hidden rounded-lg border border-linea bg-panel">
        <table className="w-full text-sm">
          <caption className="sr-only">Presencia en top, victorias y conversión por arquetipo</caption>
          <thead className="border-b border-linea">
            <tr>
              <th scope="col" className={`${th} w-10 text-left`}>
                <abbr title="Lugar" className="no-underline">
                  #
                </abbr>
              </th>
              <th scope="col" className={`${th} text-left`}>
                Arquetipo
              </th>
              <th scope="col" className={`${th} w-[38%] text-left sm:w-[32%]`}>
                Presencia en top
              </th>
              {/* En móvil se ocultan: la tabla nunca necesita scroll lateral. */}
              <th scope="col" className={`${th} hidden text-right sm:table-cell`}>
                Puestos
              </th>
              <th scope="col" className={`${th} hidden text-right sm:table-cell`}>
                Victorias
              </th>
              <th scope="col" className={`${th} text-right`}>
                Conversión
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-linea">
            {rows.map((row, index) => (
              <tr key={row.archetype.id}>
                <td className={`${td} text-tinta-3`}>{index + 1}</td>
                <td className={td}>
                  <DeckName deck={{ archetype: row.archetype, rogue_name: '' }} size="sm" search={search} />
                </td>
                <td className={td}>
                  <div className="flex items-center gap-3">
                    <PresenceBar value={row.presence} max={max} className="hidden flex-1 sm:block" />
                    <span className="w-12 shrink-0 text-right">{formatPercent(row.presence)}</span>
                  </div>
                </td>
                <td className={`${td} hidden text-right text-tinta-2 sm:table-cell`}>
                  {formatInt(row.appearances)}
                </td>
                <td className={`${td} hidden text-right text-tinta-2 sm:table-cell`}>
                  {formatInt(row.wins)}
                </td>
                <td className={`${td} text-right`}>{formatPercent(row.conversion)}</td>
              </tr>
            ))}
            {(expanded || hidden <= 0) && data.rogue.appearances > 0 && (
              <tr className="text-tinta-2">
                <td className={td} />
                <td className={td}>
                  <DeckName deck={{ archetype: null, rogue_name: 'Decks rogue' }} size="sm" />
                </td>
                <td className={td}>
                  <div className="flex items-center gap-3">
                    <PresenceBar value={data.rogue.presence} max={max} className="hidden flex-1 sm:block" />
                    <span className="w-12 shrink-0 text-right">{formatPercent(data.rogue.presence)}</span>
                  </div>
                </td>
                <td className={`${td} hidden text-right sm:table-cell`}>
                  {formatInt(data.rogue.appearances)}
                </td>
                <td className={`${td} hidden text-right sm:table-cell`}>
                  {formatInt(data.rogue.wins)}
                </td>
                <td className={`${td} text-right`}>—</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {hidden > 0 && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          icon={
            <ChevronDown
              aria-hidden
              className={`size-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
            />
          }
        >
          {expanded ? 'Mostrar menos' : `Mostrar ${plural(hidden, 'arquetipo')} más y los rogue`}
        </Button>
      )}

      <aside className="mt-6 flex max-w-3xl gap-3 rounded-lg border border-linea px-4 py-3 text-sm text-tinta-2">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-tinta-3" />
        <p>
          <span className="font-medium text-tinta">Por qué «presencia en top» y no «meta share».</span>{' '}
          Sólo registramos el top de cada torneo, no a todos los participantes. Estas cifras
          describen a los mazos que llegaron al top, no todo lo que se jugó, y no permiten calcular
          un win rate.
        </p>
      </aside>
    </section>
  )
}

function TrendSection({ query }: { query: UseQueryResult<TrendStats> }) {
  return (
    <section aria-labelledby="tendencia">
      <h2 id="tendencia" className="text-xl">
        Tendencia mensual
      </h2>
      <p className="mt-2 max-w-prose text-sm text-tinta-2">
        Presencia en top mes a mes de los 6 arquetipos más presentes del período. Todos los
        gráficos usan la misma escala, así que se pueden comparar entre sí. El mes en curso se
        agrega cuando termina.
      </p>

      {query.isError ? (
        <div className="mt-5">
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        </div>
      ) : !query.data ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : completeMonthList(query.data.months, todayISO()).length < 2 ? (
        <p className="mt-5 text-sm text-tinta-3">
          El período elegido abarca un solo mes: elige uno más largo para ver la tendencia.
        </p>
      ) : (
        <TrendMultiples data={query.data} />
      )}
    </section>
  )
}

function TrendMultiples({ data: raw }: { data: TrendStats }) {
  const { search } = useLocation()
  const today = todayISO()
  const data = {
    months: completeMonthList(raw.months, today),
    series: raw.series.map((s) => ({ ...s, points: completeMonths(s.points, today) })),
  }
  const yMax = niceMax(
    Math.max(...data.series.flatMap((s) => s.points.map((p) => p.presence)), 0),
  )

  return (
    <>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.series.map((series) => {
          const last = series.points[series.points.length - 1]
          return (
            <li key={series.archetype.id} className="rounded-lg border border-linea bg-panel p-4 pb-2">
              <div className="mb-2 flex items-baseline justify-between gap-3">
                <DeckName
                  deck={{ archetype: series.archetype, rogue_name: '' }}
                  size="sm"
                  search={search}
                />
                <span className="shrink-0 text-xs text-tinta-3">
                  {formatMonthShort(last.month)}: {formatPercent(last.presence)}
                </span>
              </div>
              <TrendChart points={series.points} yMax={yMax} height={130} compact />
            </li>
          )
        })}
      </ul>

      <details className="group mt-4">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-sm text-sm text-tinta-2 hover:text-tinta">
          <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
          Ver los datos en una tabla
        </summary>
        <div className="mt-3 overflow-x-auto rounded-lg border border-linea bg-panel">
          <table className="w-full text-sm">
            <caption className="sr-only">Presencia en top por mes</caption>
            <thead className="border-b border-linea">
              <tr>
                <th scope="col" className="px-4 py-2.5 text-left text-xs font-medium text-tinta-3">
                  Arquetipo
                </th>
                {data.months.map((m) => (
                  <th
                    key={m}
                    scope="col"
                    className="px-3 py-2.5 text-right text-xs font-medium text-tinta-3"
                  >
                    <abbr title={formatMonthYear(m)} className="no-underline">
                      {formatMonthShort(m)}
                    </abbr>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-linea">
              {data.series.map((s) => (
                <tr key={s.archetype.id}>
                  <th scope="row" className="px-4 py-2.5 text-left font-normal whitespace-nowrap">
                    {s.archetype.name}
                  </th>
                  {s.points.map((p) => (
                    <td key={p.month} className="px-3 py-2.5 text-right text-tinta-2">
                      {formatPercent(p.presence)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  )
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy aria-label="Cargando estadísticas">
      <Skeleton className="h-6 w-72" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <Skeleton className="mt-3 h-96 w-full" />
    </div>
  )
}
