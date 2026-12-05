/**
 * Leyenda interactiva de la torta. Cada fila es un botón: pasar el mouse o
 * llegar con Tab resalta su trozo; clic lo fija. Es también la versión
 * accesible del gráfico (nombre y % de cada trozo, en orden).
 */
import { DeckArt } from '@/components/deck/DeckArt'
import { formatPercent } from '@/lib/labels'
import type { ShareSlice } from '@/lib/share'

interface ShareLegendProps {
  slices: ShareSlice[]
  activeKey: string | null
  pinnedKey: string | null
  onHover: (key: string | null) => void
  onSelect: (key: string) => void
  /** Texto pequeño a la derecha del %, p. ej. "30 puestos". */
  detail?: (slice: ShareSlice) => string
  className?: string
}

export function ShareLegend({
  slices,
  activeKey,
  pinnedKey,
  onHover,
  onSelect,
  detail,
  className = '',
}: ShareLegendProps) {
  return (
    <ul className={`grid gap-0.5 ${className}`} aria-label="Mazos del gráfico">
      {slices.map((slice) => {
        const active = activeKey === slice.key
        return (
          <li key={slice.key}>
            <button
              type="button"
              aria-pressed={pinnedKey === slice.key}
              onMouseEnter={() => onHover(slice.key)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(slice.key)}
              onBlur={() => onHover(null)}
              onClick={() => onSelect(slice.key)}
              className={`flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
                active ? 'bg-panel-2 text-tinta' : 'text-tinta-2 hover:bg-panel-2/60 hover:text-tinta'
              } ${pinnedKey === slice.key ? 'ring-1 ring-tinta-3' : ''}`}
            >
              {slice.deck ? (
                <DeckArt deck={slice.deck} size="xs" />
              ) : (
                <span aria-hidden className="size-7 shrink-0 rounded-[4px] bg-linea-2" />
              )}
              <span className="min-w-0 flex-1 truncate">{slice.label}</span>
              {detail && <span className="hidden text-xs text-tinta-3 sm:inline">{detail(slice)}</span>}
              <span className="w-12 shrink-0 text-right tabular-nums text-tinta">
                {formatPercent(slice.share)}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
