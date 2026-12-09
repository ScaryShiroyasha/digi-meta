/**
 * "Reparto del top" de un torneo: una torta con cuántos puestos ocupó cada
 * mazo. Al pasar el mouse por un trozo se ven sus puestos y jugadores.
 */
import { Link } from 'react-router'
import type { Placement } from '@/api/types'
import { ShareDonut } from '@/components/charts/ShareDonut'
import { ShareLegend } from '@/components/charts/ShareLegend'
import { useSliceSelection } from '@/components/charts/useSliceSelection'
import { DeckArt } from '@/components/deck/DeckArt'
import { cardClass } from '@/components/ui/Card'
import { RankNumeral } from '@/components/deck/RankNumeral'
import { formatPercent, plural } from '@/lib/labels'
import { buildTournamentSlices } from '@/lib/share'
import type { TournamentSlice } from '@/lib/share'

export function TournamentShare({ placements }: { placements: Placement[] }) {
  const slices = buildTournamentSlices(placements)
  const selection = useSliceSelection(slices)
  const total = placements.length

  return (
    <section aria-labelledby="reparto" className={`p-5 sm:p-6 ${cardClass}`}>
      <h2 id="reparto" className="text-xl">
        Reparto del top
      </h2>
      <p className="mt-1 text-sm text-tinta-2">
        {plural(slices.length, 'mazo distinto', 'mazos distintos')} en {total} puestos. Pasa el mouse
        por un trozo para ver quién lo jugó.
      </p>

      <div className="mt-5 grid items-start gap-8 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        <ShareDonut
          slices={slices}
          activeKey={selection.activeKey}
          onHover={selection.hover}
          onSelect={selection.toggle}
          label={`Gráfico de torta: reparto del top ${total} por mazo. Los valores están en la lista.`}
          className="max-w-[15rem]"
          center={
            selection.isDefault || !selection.shown ? (
              <>
                <span className="font-cond text-2xl font-semibold leading-none">Top {total}</span>
                <span className="mt-1 text-xs text-tinta-3">{plural(slices.length, 'mazo')}</span>
              </>
            ) : (
              <>
                <span className="font-cond text-2xl font-semibold leading-none">
                  {selection.shown.value} de {total}
                </span>
                <span className="mt-1 line-clamp-2 text-xs text-tinta-2">{selection.shown.label}</span>
              </>
            )
          }
        />

        <div className="flex min-w-0 flex-col gap-4">
          <div aria-live="polite">
            {selection.shown && <SliceDetail slice={selection.shown} total={total} />}
          </div>
          <ShareLegend
            slices={slices}
            activeKey={selection.activeKey}
            pinnedKey={selection.pinnedKey}
            onHover={selection.hover}
            onSelect={selection.toggle}
            detail={(s) => plural(s.value, 'puesto')}
          />
        </div>
      </div>
    </section>
  )
}

function SliceDetail({ slice, total }: { slice: TournamentSlice; total: number }) {
  const archetype = slice.deck?.archetype ?? null
  return (
    <article className="rounded-lg bg-panel-2 p-4">
      <div className="flex items-center gap-3">
        {slice.deck && <DeckArt deck={slice.deck} size="md" />}
        <div className="min-w-0">
          <h3 className="truncate text-lg leading-tight">
            {archetype ? (
              <Link to={`/arquetipos/${archetype.slug}`} className="link">
                {archetype.name}
              </Link>
            ) : (
              <>
                {slice.label}{' '}
                <span className="rounded-sm border border-linea-2 px-1.5 align-[2px] font-sans text-xs font-normal text-tinta-2">
                  rogue
                </span>
              </>
            )}
          </h3>
          <p className="text-sm text-tinta-3">
            {slice.value} de {total} puestos ({formatPercent(slice.share)})
          </p>
        </div>
      </div>
      <ol className="mt-3 flex flex-col gap-1.5 border-t border-linea pt-3 text-sm">
        {slice.placements.map((p) => (
          <li key={p.position} className="flex items-center gap-3">
            <RankNumeral position={p.position} size="sm" className="w-6" />
            <span className="truncate text-tinta-2">{p.player_name || 'Jugador sin nombre'}</span>
          </li>
        ))}
      </ol>
    </article>
  )
}
