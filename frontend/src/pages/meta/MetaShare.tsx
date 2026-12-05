/**
 * "Participación en el top": la torta del meta con su leyenda y una ficha
 * que muestra el detalle del mazo bajo el mouse (o el más presente, en reposo).
 *
 * La torta, la leyenda y la ficha comparten el estado de useSliceSelection:
 * pasar el mouse por un trozo o por una fila de la leyenda resalta lo mismo.
 */
import { ArrowDown, ArrowUp, Minus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { MetaStats } from '@/api/types'
import { ShareDonut } from '@/components/charts/ShareDonut'
import { ShareLegend } from '@/components/charts/ShareLegend'
import { useSliceSelection } from '@/components/charts/useSliceSelection'
import { DeckArt } from '@/components/deck/DeckArt'
import { Card } from '@/components/ui/Card'
import { compareMeta } from '@/lib/compare'
import type { CompareRow } from '@/lib/compare'
import { COLOR_LABELS, colorCategory, formatInt, formatPercent, formatPoints, plural } from '@/lib/labels'
import { buildMetaSlices } from '@/lib/share'
import type { MetaSlice } from '@/lib/share'

export interface PreviousPeriod {
  /** "BT-25" u "octubre": contra qué se compara. */
  label: string
  stats: MetaStats
}

interface ShareSectionProps {
  meta: MetaStats
  /** Período anterior para mostrar cuánto cambió cada mazo (null = no comparar). */
  previous: PreviousPeriod | null
  /** "en BT-26", "en noviembre de 2026"... */
  scopeText: string
  /** Filtros actuales, para que el link a la ficha del arquetipo los conserve. */
  search: string
}

export function ShareSection({ meta, previous, scopeText, search }: ShareSectionProps) {
  const slices = buildMetaSlices(meta)
  const selection = useSliceSelection(slices)
  const changes = previous ? compareMeta(previous.stats, meta) : []

  return (
    <Card
      title="Participación en el top"
      titleId="participacion"
      description={
        <>
          Qué parte de los {formatInt(meta.total_slots)} puestos de top ocupó cada mazo {scopeText}.
          Pasa el mouse por un trozo, o por un mazo de la lista, para ver su detalle.
        </>
      }
    >
      <div className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)_minmax(0,17rem)]">
        <ShareDonut
          slices={slices}
          activeKey={selection.activeKey}
          onHover={selection.hover}
          onSelect={selection.toggle}
          label={`Gráfico de torta: participación en el top ${scopeText}. Los valores están en la lista.`}
          className="max-w-[21rem]"
          center={<DonutCenter meta={meta} slice={selection.isDefault ? null : selection.shown} />}
        />

        <div aria-live="polite">
          {selection.shown && (
            <SliceDetail
              slice={selection.shown}
              meta={meta}
              previous={previous}
              changes={changes}
              isDefault={selection.isDefault}
              search={search}
            />
          )}
        </div>

        <ShareLegend
          slices={slices}
          activeKey={selection.activeKey}
          pinnedKey={selection.pinnedKey}
          onHover={selection.hover}
          onSelect={selection.toggle}
          className="lg:col-span-2 lg:grid-cols-2 xl:col-span-1 xl:grid-cols-1"
        />
      </div>
    </Card>
  )
}

function DonutCenter({ meta, slice }: { meta: MetaStats; slice: MetaSlice | null }) {
  if (!slice) {
    return (
      <>
        <span className="font-cond text-3xl font-semibold leading-none">{formatInt(meta.total_slots)}</span>
        <span className="mt-1 text-xs text-tinta-2">puestos de top</span>
        <span className="text-xs text-tinta-3">{plural(meta.tournaments, 'torneo')}</span>
      </>
    )
  }
  return (
    <>
      <span className="font-cond text-3xl font-semibold leading-none">{formatPercent(slice.share)}</span>
      <span className="mt-1 line-clamp-2 text-xs text-tinta-2">{slice.label}</span>
    </>
  )
}

interface SliceDetailProps {
  slice: MetaSlice
  meta: MetaStats
  previous: PreviousPeriod | null
  changes: CompareRow[]
  isDefault: boolean
  search: string
}

/** La ficha del trozo: cambia según sea un arquetipo, los rogue u "Otros". */
function SliceDetail({ slice, meta, previous, changes, isDefault, search }: SliceDetailProps) {
  const archetype = slice.deck?.archetype ?? null
  const change = archetype ? changes.find((c) => c.archetype.id === archetype.id) : undefined
  const rogueDelta =
    slice.kind === 'rogue' && previous ? meta.rogue.presence - previous.stats.rogue.presence : undefined

  return (
    // @container: la ficha se acomoda a su propio ancho (no al de la pantalla).
    // Angosta, la carta va arriba del nombre para que nombres largos no se salgan.
    <article className="@container rounded-lg bg-panel-2 p-5 sm:p-6">
      {isDefault && (
        <p className="mb-4 text-xs text-tinta-3">
          El mazo con más presencia. Pasa el mouse por otro trozo para ver el suyo.
        </p>
      )}
      <div className="flex flex-col gap-4 @md:flex-row @md:gap-5">
        {slice.deck ? (
          <DeckArt deck={slice.deck} size="lg" />
        ) : (
          <span
            aria-hidden
            className="grid h-32 w-24 shrink-0 place-items-center rounded-lg bg-linea-2 font-dot text-3xl font-black sm:h-40 sm:w-30"
          >
            +{slice.members?.length ?? 0}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="text-xl leading-tight sm:text-2xl">
            {archetype ? (
              <Link to={`/arquetipos/${archetype.slug}${search}`} className="link">
                {archetype.name}
              </Link>
            ) : (
              slice.label
            )}
          </h3>
          <p className="mt-0.5 text-sm text-tinta-3">
            {archetype
              ? `${colorCategory(archetype.colors.length)}: ${archetype.colors.map((c) => COLOR_LABELS[c]).join(', ')}`
              : slice.kind === 'rogue'
                ? 'Mazos sin arquetipo registrado'
                : 'Mazos con poca presencia, agrupados'}
          </p>
          <p className="mt-4 flex items-baseline gap-2">
            <span className="font-cond text-4xl font-semibold leading-none">
              {formatPercent(slice.share)}
            </span>
            <span className="text-sm text-tinta-2">del top</span>
          </p>
          <p className="mt-1 text-sm text-tinta-3">
            {formatInt(slice.value)} de {formatInt(meta.total_slots)} puestos
          </p>
        </div>
      </div>

      {slice.kind === 'other' ? (
        <ul className="mt-5 grid gap-x-6 gap-y-1.5 border-t border-linea pt-4 text-sm sm:grid-cols-2">
          {slice.members?.map((row) => (
            <li key={row.archetype.id} className="flex justify-between gap-3">
              <Link to={`/arquetipos/${row.archetype.slug}${search}`} className="link truncate text-tinta-2">
                {row.archetype.name}
              </Link>
              <span className="tabular-nums text-tinta-3">{formatPercent(row.presence)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-linea pt-4 text-sm">
          <Stat label="Victorias" value={formatInt(slice.wins)} />
          {slice.row && <Stat label="Conversión a victoria" value={formatPercent(slice.row.conversion)} />}
          {slice.row && <Stat label="Mejor resultado" value={`${slice.row.best_finish}° lugar`} />}
          {previous && (
            <Stat
              label={`Cambio vs ${previous.label}`}
              value={
                <ChangeValue
                  delta={change?.delta ?? rogueDelta}
                  isNew={!!change?.isNew && previous.stats.tournaments > 0}
                />
              }
            />
          )}
        </dl>
      )}

      {archetype && (
        <Link
          to={`/arquetipos/${archetype.slug}${search}`}
          className="link mt-5 inline-block text-sm text-tinta-2"
        >
          Ver la ficha de {archetype.name}
        </Link>
      )}
    </article>
  )
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-tinta-3">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  )
}

function ChangeValue({ delta, isNew }: { delta: number | undefined; isNew: boolean }) {
  if (delta === undefined) return <span className="text-tinta-3">Sin datos</span>
  const Icon = delta > 0 ? ArrowUp : delta < 0 ? ArrowDown : Minus
  return (
    <span className="inline-flex items-center gap-1.5 tabular-nums">
      <Icon aria-hidden className="size-3.5 text-tinta-2" />
      {formatPoints(delta)}
      {isNew && (
        <span className="rounded-sm bg-acento px-1.5 text-xs font-semibold text-noche">nuevo</span>
      )}
    </span>
  )
}
