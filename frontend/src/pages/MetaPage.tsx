/**
 * Dashboard del meta (PLAN.md §7), por edición. Tres preguntas, en orden:
 *  1. ¿Qué mazos llegan al top y cuáles lo convierten en victoria?
 *  2. ¿Cómo les fue en las ediciones anteriores?
 *  3. ¿Qué colores dominan?
 *
 * Una sola fila de filtros arriba afecta a todo lo de abajo. Por defecto
 * se muestra la edición vigente (el formato que se está jugando hoy).
 */
import { useQuery } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'
import { ChevronDown, Info } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { queries } from '@/api/queries'
import type { Edition, MetaStats, StatsFilters, TrendStats } from '@/api/types'
import { ColorBars } from '@/components/charts/ColorBars'
import { PresenceBar } from '@/components/charts/PresenceBar'
import { TrendChart } from '@/components/charts/TrendChart'
import { DeckName } from '@/components/deck/DeckName'
import {
  ClearFilters,
  EditionFilter,
  FormatFilter,
  MonthFilter,
  StoreFilter,
} from '@/components/filters/Filters'
import { useEditionScope } from '@/components/filters/useEditionScope'
import { ButtonLink } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States'
import { editionChartPoints, niceMax } from '@/lib/chart'
import { addDays, formatDay, formatMonthYear, todayISO } from '@/lib/dates'
import { previousEdition } from '@/lib/editions'
import { readStatsFilters, withParam } from '@/lib/filters'
import { formatInt, formatPercent, plural } from '@/lib/labels'
import { isMonth, monthDateRange, monthsOf, previousMonth } from '@/lib/months'
import { ShareSection } from './meta/MetaShare'
import type { PreviousPeriod } from './meta/MetaShare'

const VISIBLE_ROWS = 10
const TREND_SERIES = 6

export default function MetaPage() {
  const scope = useEditionScope('current')
  if (!scope.ready) {
    return scope.error ? <ErrorState error={scope.error} /> : <DashboardSkeleton />
  }
  return (
    <MetaDashboard
      released={scope.released}
      current={scope.current}
      selected={scope.selected}
      upcoming={scope.upcoming}
    />
  )
}

interface DashboardProps {
  released: Edition[]
  current: Edition | null
  selected: Edition | null
  upcoming: Edition | null
}

function MetaDashboard({ released, current, selected, upcoming }: DashboardProps) {
  const [params] = useSearchParams()
  const { search } = useLocation()
  const months = monthsOf(selected, released, todayISO())
  const monthParam = params.get('mes')
  const month = isMonth(monthParam) && months.includes(monthParam) ? monthParam : undefined
  const filters = readStatsFilters(params, selected?.slug, month)
  const meta = useQuery(queries.metaStats(filters))
  const trend = useQuery(queries.trendStats(filters))
  const colors = useQuery(queries.colorStats(filters))
  const previous = selected ? previousEdition(released, selected) : null

  // Contra qué se compara cada mazo en la ficha de la torta: el mes anterior
  // (si se eligió un mes) o la edición anterior.
  const previousScope = previousPeriodOf(filters, month, previous)
  const previousQuery = useQuery({
    ...queries.metaStats(previousScope?.filters ?? {}),
    enabled: previousScope !== null,
  })
  const previousPeriod: PreviousPeriod | null =
    previousScope && previousQuery.data
      ? { label: previousScope.label, stats: previousQuery.data }
      : null

  // El link a la comparación conserva tipo de torneo y tienda (no el mes: compara ediciones completas).
  const compareParams = withParam(withParam(params, 'edicion', undefined), 'desde', previous?.slug)
  compareParams.delete('mes')
  compareParams.set('hasta', selected?.slug ?? '')
  const scopeText = month
    ? `en ${formatMonthYear(month)}${selected ? ` (${selected.code})` : ''}`
    : selected
      ? `en ${selected.code}`
      : 'en todas las ediciones'

  return (
    <>
      <PageHeader
        title={selected ? `Meta de ${selected.code}` : 'Meta de todas las ediciones'}
        description={<EditionPeriod edition={selected} released={released} current={current} />}
        actions={
          previous && (
            <ButtonLink to={`/meta/comparar?${compareParams.toString()}`} variant="secondary">
              Comparar con {previous.code}
            </ButtonLink>
          )
        }
      >
        {upcoming && selected?.id === current?.id && (
          <p className="mt-1 text-sm text-tinta-3">
            {upcoming.code} {upcoming.name} entra en vigencia el {formatDay(upcoming.release_date)}.
          </p>
        )}
      </PageHeader>

      <div
        role="search"
        aria-label="Filtrar estadísticas"
        className="mb-10 flex flex-wrap items-end gap-x-4 gap-y-3 border-b border-linea pb-6"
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
          Prueba con otra edición u otro mes, o quita el filtro de tipo de torneo o tienda.
        </EmptyState>
      ) : (
        <div
          className={`flex flex-col gap-14 transition-opacity ${meta.isPlaceholderData ? 'opacity-60' : ''}`}
        >
          <ShareSection
            meta={meta.data}
            previous={previousPeriod}
            scopeText={scopeText}
            search={search}
          />
          <PresenceSection data={meta.data} />
          <TrendSection
            query={trend}
            meta={meta.data}
            current={current}
            editionLabel={selected?.code}
          />
          <section aria-labelledby="colores" className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:gap-14">
            <div>
              <h2 id="colores" className="text-xl">
                Presencia por color
              </h2>
              <p className="mt-2 max-w-prose text-sm text-tinta-2">
                Un mazo de dos colores cuenta para ambos, así que la suma pasa de 100%. Los mazos
                de 3 o más colores van juntos en Multicolor.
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

/**
 * El período anterior al que se está mirando, con sus filtros:
 *  - con un mes elegido: el mes anterior (de cualquier edición, como en los
 *    reportes mensuales);
 *  - si no: la edición anterior completa.
 */
function previousPeriodOf(
  filters: StatsFilters,
  month: string | undefined,
  previousEditionOfSelected: Edition | null,
): { label: string; filters: StatsFilters } | null {
  const base = { format: filters.format, store: filters.store }
  if (month) {
    const prev = previousMonth(month)
    const range = monthDateRange(prev)
    return {
      label: formatMonthYear(prev).replace(/ de \d{4}$/, ''),
      filters: { ...base, date_from: range.from, date_to: range.to },
    }
  }
  if (filters.edition && previousEditionOfSelected) {
    return { label: previousEditionOfSelected.code, filters: { ...base, edition: previousEditionOfSelected.slug } }
  }
  return null
}

/** "Timeless Bonds, vigente desde el 4 sep 2026" o "del 22 may al 3 sep 2026". */
function EditionPeriod({
  edition,
  released,
  current,
}: {
  edition: Edition | null
  released: Edition[]
  current: Edition | null
}) {
  if (!edition) return <>Todos los torneos reportados, de todas las ediciones.</>
  if (edition.id === current?.id) {
    return (
      <>
        {edition.code} {edition.name}, el formato vigente desde el {formatDay(edition.release_date)}.
      </>
    )
  }
  const next = released.find((e) => e.release_date > edition.release_date)
  return (
    <>
      {edition.code} {edition.name}, del {formatDay(edition.release_date)}
      {next && <> al {formatDay(addDays(next.release_date, -1))}</>}.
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
  const td = 'px-3 py-2.5 first:pl-4 last:pr-4'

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
                  <DeckName
                    deck={{ archetype: row.archetype, rogue_name: '' }}
                    size="sm"
                    art
                    search={search}
                  />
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
                  <DeckName deck={{ archetype: null, rogue_name: 'Decks rogue' }} size="sm" art />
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
        <button
          type="button"
          className="mt-2 inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm text-tinta-2 hover:bg-panel-2 hover:text-tinta"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
        >
          <ChevronDown
            aria-hidden
            className={`size-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
          />
          {expanded ? 'Mostrar menos' : `Mostrar ${plural(hidden, 'arquetipo')} más y los rogue`}
        </button>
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

interface TrendSectionProps {
  query: UseQueryResult<TrendStats>
  meta: MetaStats
  current: Edition | null
  editionLabel?: string
}

function TrendSection({ query, meta, current, editionLabel }: TrendSectionProps) {
  return (
    <section aria-labelledby="evolucion">
      <h2 id="evolucion" className="text-xl">
        Evolución por edición
      </h2>
      <p className="mt-2 max-w-prose text-sm text-tinta-2">
        Presencia en top en cada edición de los {TREND_SERIES} mazos más presentes
        {editionLabel ? ` en ${editionLabel}` : ''}. Todos los gráficos usan la misma escala. El
        punto hueco es la edición en curso: sus números todavía cambian.
      </p>

      {query.isError ? (
        <div className="mt-5">
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        </div>
      ) : !query.data ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: TREND_SERIES }, (_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : query.data.editions.length < 2 ? (
        <p className="mt-5 text-sm text-tinta-3">
          Hay datos de una sola edición: la evolución aparece cuando haya al menos dos.
        </p>
      ) : (
        <TrendMultiples data={query.data} meta={meta} current={current} />
      )}
    </section>
  )
}

function TrendMultiples({
  data,
  meta,
  current,
}: {
  data: TrendStats
  meta: MetaStats
  current: Edition | null
}) {
  const { search } = useLocation()
  // Los mismos mazos de la tabla (los más presentes del alcance elegido), en el mismo orden.
  const series = meta.rows
    .slice(0, TREND_SERIES)
    .flatMap((row) => data.series.filter((s) => s.archetype.id === row.archetype.id))
  const yMax = niceMax(Math.max(...series.flatMap((s) => s.points.map((p) => p.presence)), 0))

  return (
    <>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {series.map((s) => (
          <li key={s.archetype.id} className="rounded-lg border border-linea bg-panel p-4 pb-2">
            <div className="mb-2">
              <DeckName deck={{ archetype: s.archetype, rogue_name: '' }} size="sm" art search={search} />
            </div>
            <TrendChart
              points={editionChartPoints(s.points, data.editions, current)}
              yMax={yMax}
              height={130}
              compact
            />
          </li>
        ))}
      </ul>

      <details className="group mt-4">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-sm text-sm text-tinta-2 hover:text-tinta">
          <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
          Ver los datos en una tabla
        </summary>
        <div className="mt-3 overflow-x-auto rounded-lg border border-linea bg-panel">
          <table className="w-full text-sm">
            <caption className="sr-only">Presencia en top por edición</caption>
            <thead className="border-b border-linea">
              <tr>
                <th scope="col" className="px-4 py-2.5 text-left text-xs font-medium text-tinta-3">
                  Arquetipo
                </th>
                {data.editions.map((e) => (
                  <th
                    key={e.slug}
                    scope="col"
                    className="px-3 py-2.5 text-right text-xs font-medium text-tinta-3"
                  >
                    {e.code}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-linea">
              {series.map((s) => (
                <tr key={s.archetype.id}>
                  <th scope="row" className="px-4 py-2.5 text-left font-normal whitespace-nowrap">
                    {s.archetype.name}
                  </th>
                  {s.points.map((p) => (
                    <td key={p.edition} className="px-3 py-2.5 text-right text-tinta-2">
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
      <Skeleton className="h-10 w-72" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <Skeleton className="mt-3 h-96 w-full" />
    </div>
  )
}
