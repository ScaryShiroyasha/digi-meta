/**
 * Cambios entre dos ediciones: qué mazos entraron al meta, cuáles salieron
 * y cuáles subieron o bajaron. Ej.: /meta/comparar?desde=bt-25&hasta=bt-26
 *
 * Los datos son dos llamadas a /api/stats/meta/ (una por edición) que se
 * comparan en lib/compare.ts.
 */
import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Info, TriangleAlert } from 'lucide-react'
import { useId } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { queries } from '@/api/queries'
import type { Edition, MetaStats } from '@/api/types'
import { DeckName } from '@/components/deck/DeckName'
import { ClearFilters, EventTypeFilter, StoreFilter } from '@/components/filters/Filters'
import { useEditionScope } from '@/components/filters/useEditionScope'
import { cardClass, toolbarClass } from '@/components/ui/Card'
import { Select } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States'
import { niceMax } from '@/lib/chart'
import {
  FEW_TOURNAMENTS,
  META_THRESHOLD,
  MOVE_THRESHOLD,
  compareMeta,
  groupMovements,
} from '@/lib/compare'
import type { CompareRow } from '@/lib/compare'
import { previousEdition } from '@/lib/editions'
import { readStatsFilters } from '@/lib/filters'
import { formatInt, formatPercent, formatPoints, plural } from '@/lib/labels'

/** "2 pp": el umbral de "subió/bajó", sin signo. */
const MOVE_LABEL = `${formatInt(MOVE_THRESHOLD * 100)} pp`

export default function ComparePage() {
  const scope = useEditionScope('current')
  const [params] = useSearchParams()

  if (!scope.ready) {
    return scope.error ? <ErrorState error={scope.error} /> : <CompareSkeleton />
  }
  if (scope.released.length < 2) {
    return (
      <EmptyState title="Para comparar se necesitan al menos dos ediciones con torneos." />
    )
  }

  const bySlug = (slug: string | null) => scope.released.find((e) => e.slug === slug) ?? null
  const after = bySlug(params.get('hasta')) ?? scope.current ?? scope.released[scope.released.length - 1]
  const before =
    bySlug(params.get('desde')) ?? previousEdition(scope.released, after) ?? scope.released[0]

  return <Comparison released={scope.released} before={before} after={after} />
}

function Comparison({
  released,
  before,
  after,
}: {
  released: Edition[]
  before: Edition
  after: Edition
}) {
  const [params] = useSearchParams()
  const { search } = useLocation()
  const beforeQuery = useQuery(queries.metaStats(readStatsFilters(params, before.slug)))
  const afterQuery = useQuery(queries.metaStats(readStatsFilters(params, after.slug)))
  const same = before.id === after.id

  // Volver al dashboard con la edición "hasta" y los mismos filtros.
  const back = new URLSearchParams(params)
  back.delete('desde')
  back.delete('hasta')
  back.set('edicion', after.slug)

  return (
    <>
      <Link
        to={`/meta?${back.toString()}`}
        className="link inline-flex items-center gap-1.5 text-sm text-tinta-2"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Meta
      </Link>

      <div className="mt-6">
        <PageHeader
          title={`Cambios de ${before.code} a ${after.code}`}
          description="Qué mazos entraron al meta, cuáles salieron y cuáles ganaron o perdieron presencia en el top entre dos ediciones."
        />
      </div>

      <div
        role="search"
        aria-label="Elegir ediciones y filtros"
        className={`mb-8 ${toolbarClass}`}
      >
        <EditionSelect param="desde" label="Desde" value={before} released={released} />
        <ArrowRight aria-hidden className="mb-3 hidden size-4 text-tinta-3 sm:block" />
        <EditionSelect param="hasta" label="Hasta" value={after} released={released} />
        <div className="w-48 max-w-full">
          <EventTypeFilter />
        </div>
        <div className="w-60 max-w-full">
          <StoreFilter />
        </div>
        <ClearFilters keys={['tipo', 'tienda']} />
      </div>

      {same ? (
        <EmptyState title="Elegiste la misma edición dos veces.">
          Cambia «Desde» o «Hasta» para ver qué se movió entre dos ediciones distintas.
        </EmptyState>
      ) : beforeQuery.isError || afterQuery.isError ? (
        <ErrorState
          error={beforeQuery.error ?? afterQuery.error}
          onRetry={() => {
            void beforeQuery.refetch()
            void afterQuery.refetch()
          }}
        />
      ) : !beforeQuery.data || !afterQuery.data ? (
        <CompareSkeleton />
      ) : (
        <CompareBody
          before={before}
          after={after}
          beforeStats={beforeQuery.data}
          afterStats={afterQuery.data}
          search={search}
          stale={beforeQuery.isPlaceholderData || afterQuery.isPlaceholderData}
        />
      )}
    </>
  )
}

function EditionSelect({
  param,
  label,
  value,
  released,
}: {
  param: 'desde' | 'hasta'
  label: string
  value: Edition
  released: Edition[]
}) {
  const id = useId()
  const [, setParams] = useSearchParams()
  return (
    <div className="flex w-56 max-w-full flex-col gap-1">
      <label htmlFor={id} className="text-xs text-tinta-3">
        {label}
      </label>
      <Select
        id={id}
        value={value.slug}
        onChange={(e) =>
          setParams(
            (current) => {
              const next = new URLSearchParams(current)
              next.set(param, e.target.value)
              return next
            },
            { replace: true },
          )
        }
      >
        {[...released].reverse().map((edition) => (
          <option key={edition.slug} value={edition.slug}>
            {edition.code} {edition.name}
          </option>
        ))}
      </Select>
    </div>
  )
}

interface CompareBodyProps {
  before: Edition
  after: Edition
  beforeStats: MetaStats
  afterStats: MetaStats
  search: string
  stale: boolean
}

function CompareBody({ before, after, beforeStats, afterStats, search, stale }: CompareBodyProps) {
  const rows = compareMeta(beforeStats, afterStats)
  const groups = groupMovements(rows)
  const few = [
    { edition: before, stats: beforeStats },
    { edition: after, stats: afterStats },
  ].filter(({ stats }) => stats.tournaments < FEW_TOURNAMENTS)

  return (
    <div className={`flex flex-col gap-12 transition-opacity ${stale ? 'opacity-60' : ''}`}>
      <div className="flex flex-col gap-3">
        <p className="text-sm text-tinta-2">
          {before.code}: {plural(beforeStats.tournaments, 'torneo')},{' '}
          {plural(beforeStats.total_slots, 'puesto')} de top. {after.code}:{' '}
          {plural(afterStats.tournaments, 'torneo')}, {plural(afterStats.total_slots, 'puesto')} de
          top.
        </p>
        {few.length > 0 && (
          <p className="flex max-w-3xl gap-2 rounded-lg border border-linea-2 px-4 py-3 text-sm text-tinta-2">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-tinta-3" />
            {few.map(({ edition }) => edition.code).join(' y ')}{' '}
            {few.length === 1 ? 'tiene' : 'tienen'} menos de {FEW_TOURNAMENTS} torneos: un par de
            resultados pueden mover mucho los porcentajes.
          </p>
        )}
      </div>

      <section aria-label="Movimientos" className="grid gap-6 md:grid-cols-2">
        <MovementGroup
          title="Entraron al meta"
          description={`Menos de ${formatPercent(META_THRESHOLD)} en ${before.code}, ${formatPercent(META_THRESHOLD)} o más en ${after.code}.`}
          rows={groups.entered}
          empty="Ningún mazo entró al meta."
          search={search}
        />
        <MovementGroup
          title="Salieron del meta"
          description={`${formatPercent(META_THRESHOLD)} o más en ${before.code}, menos de ${formatPercent(META_THRESHOLD)} en ${after.code}.`}
          rows={groups.dropped}
          empty="Ningún mazo salió del meta."
          search={search}
        />
        <MovementGroup
          title="Subieron"
          description={`Siguen en el meta y ganaron ${MOVE_LABEL} o más.`}
          rows={groups.rose}
          empty="Ningún mazo del meta subió con fuerza."
          search={search}
        />
        <MovementGroup
          title="Bajaron"
          description={`Siguen en el meta y perdieron ${MOVE_LABEL} o más.`}
          rows={groups.fell}
          empty="Ningún mazo del meta bajó con fuerza."
          search={search}
        />
      </section>

      <Dumbbells rows={rows} before={before} after={after} search={search} />

      <aside className="flex max-w-3xl gap-3 rounded-lg border border-linea bg-panel px-4 py-3 text-sm text-tinta-2">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-tinta-3" />
        <p>
          <span className="font-medium text-tinta">Cómo se clasifica.</span> Un mazo está «en el
          meta» si ocupa al menos el {formatPercent(META_THRESHOLD)} de los puestos de top de la
          edición. «Subió» o «bajó» significa un cambio de {MOVE_LABEL} (puntos porcentuales) o
          más en su presencia. «Nuevo» marca a los mazos que no tuvieron ni
          un puesto de top en {before.code}.
        </p>
      </aside>
    </div>
  )
}

function MovementGroup({
  title,
  description,
  rows,
  empty,
  search,
}: {
  title: string
  description: string
  rows: CompareRow[]
  empty: string
  search: string
}) {
  return (
    <section className={`min-w-0 p-5 sm:p-6 ${cardClass}`}>
      <h2 className="text-xl">
        {title} <span className="font-sans text-base font-normal text-tinta-2">({rows.length})</span>
      </h2>
      <p className="mt-1 text-sm text-tinta-2">{description}</p>
      {rows.length === 0 ? (
        <p className="mt-4 rounded-lg bg-panel-2 px-4 py-3 text-sm text-tinta-2">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-linea">
          {rows.map((row) => (
            <li
              key={row.archetype.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5"
            >
              {/* flex-auto (no flex-1): el nombre mide lo que mide su texto, así que en
                  pantallas angostas los números bajan a otra línea en vez de cortar el nombre. */}
              <span className="flex min-w-0 flex-auto items-center gap-2">
                <DeckName
                  deck={{ archetype: row.archetype, rogue_name: '' }}
                  size="md"
                  art
                  search={search}
                />
                {row.isNew && (
                  <span className="shrink-0 rounded-sm bg-acento px-1.5 text-xs font-semibold text-noche">
                    nuevo
                  </span>
                )}
              </span>
              <span className="ml-auto shrink-0 text-right text-sm tabular-nums">
                <span className="text-tinta-3">
                  {formatPercent(row.before.presence)} → {formatPercent(row.after.presence)}
                </span>
                <span className="ml-3 inline-flex items-center gap-1 font-medium">
                  <DeltaIcon delta={row.delta} />
                  {formatPoints(row.delta)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function DeltaIcon({ delta }: { delta: number }) {
  if (delta === 0) return null
  return delta > 0 ? (
    <ArrowUp aria-hidden className="size-3.5 text-tinta-2" />
  ) : (
    <ArrowDown aria-hidden className="size-3.5 text-tinta-2" />
  )
}

/**
 * Gráfico de "mancuernas": por cada mazo, un punto hueco en la edición
 * anterior y uno lleno en la nueva, unidos por una línea. La línea punteada
 * vertical es el umbral del meta. Hecho en HTML (no Recharts): son sólo
 * posiciones en porcentaje y así es fácil de leer con lector de pantalla.
 */
function Dumbbells({
  rows,
  before,
  after,
  search,
}: {
  rows: CompareRow[]
  before: Edition
  after: Edition
  search: string
}) {
  const visible = rows.filter((r) => r.before.appearances > 0 || r.after.appearances > 0)
  const scale = niceMax(Math.max(...visible.map((r) => Math.max(r.before.presence, r.after.presence)), 0))
  const x = (value: number) => `${(value / scale) * 100}%`

  return (
    <section aria-labelledby="todos" className={`p-5 sm:p-6 ${cardClass}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="todos" className="text-xl">
            Todos los mazos
          </h2>
          <p className="mt-1 text-sm text-tinta-2">
            Presencia en top en cada edición, ordenados por {after.code}.
          </p>
        </div>
        <Legend>
          <span className="inline-flex items-center gap-1.5">
            <Dot hollow /> {before.code}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Dot /> {after.code}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 border-l border-dashed border-tinta-3" /> umbral del meta (
            {formatPercent(META_THRESHOLD)})
          </span>
        </Legend>
      </div>

      <ul className="mt-5 rounded-lg bg-panel-2 px-4 py-2">
        {visible.map((row) => {
          const lo = Math.min(row.before.presence, row.after.presence)
          const hi = Math.max(row.before.presence, row.after.presence)
          return (
            <li
              key={row.archetype.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 border-b border-linea py-2.5 last:border-0 md:grid-cols-[13rem_minmax(0,1fr)_9.5rem]"
            >
              <DeckName
                deck={{ archetype: row.archetype, rogue_name: '' }}
                size="sm"
                art
                search={search}
              />
              {/* Pista del gráfico: en móvil baja a su propia fila, a todo el ancho. */}
              <div aria-hidden className="relative col-span-2 h-4 md:col-span-1">
                <span className="absolute inset-x-0 top-1/2 h-px bg-linea" />
                <span
                  className="absolute top-0 bottom-0 border-l border-dashed border-tinta-3/70"
                  style={{ left: x(META_THRESHOLD) }}
                />
                <span
                  className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-tinta-3/60"
                  style={{ left: x(lo), width: `calc(${x(hi)} - ${x(lo)})` }}
                />
                <Dot hollow style={{ left: x(row.before.presence) }} positioned />
                <Dot style={{ left: x(row.after.presence) }} positioned />
              </div>
              <p className="col-start-2 row-start-1 text-right text-sm tabular-nums md:col-start-3">
                <span className="sr-only">
                  {before.code}: {formatPercent(row.before.presence)}. {after.code}:{' '}
                  {formatPercent(row.after.presence)}.
                </span>
                <span aria-hidden>
                  <span className="text-tinta-3">{formatPercent(row.before.presence)}</span>
                  {' → '}
                  {formatPercent(row.after.presence)}
                </span>
              </p>
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-xs text-tinta-3">Escala de 0 a {formatPercent(scale)}.</p>
    </section>
  )
}

function Legend({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-tinta-2">{children}</div>
}

function Dot({
  hollow = false,
  positioned = false,
  style,
}: {
  hollow?: boolean
  positioned?: boolean
  style?: CSSProperties
}) {
  return (
    <span
      style={style}
      className={`inline-block size-2.5 rounded-full ${
        hollow ? 'border-[1.5px] border-tinta-2 bg-panel-2' : 'bg-acento'
      } ${positioned ? 'absolute top-1/2 -translate-x-1/2 -translate-y-1/2' : ''}`}
    />
  )
}

function CompareSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy aria-label="Cargando comparación">
      <Skeleton className="h-10 w-80 max-w-full" />
      <div className="mt-4 grid gap-8 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-40" />
        ))}
      </div>
    </div>
  )
}
