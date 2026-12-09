/**
 * Presencia en top por color del juego: barras horizontales en HTML.
 *
 * Aquí el color SÍ es el dato (el rojo del juego es rojo), pero nunca va
 * solo: cada barra tiene su nombre al lado y su valor al final.
 */
import type { ColorStat } from '@/api/types'
import { GAME_COLOR_ORDER, GAME_COLOR_VAR } from '@/components/deck/gameColors'
import { COLOR_LABELS, formatPercent, plural } from '@/lib/labels'

interface ColorBarsProps {
  rows: ColorStat[]
}

function fillFor(color: ColorStat['color']) {
  if (color === 'Multicolor') {
    // Multicolor: los 7 colores en franjas, como el logo.
    const stops = GAME_COLOR_ORDER.map((c, i) => {
      const from = (i / GAME_COLOR_ORDER.length) * 100
      const to = ((i + 1) / GAME_COLOR_ORDER.length) * 100
      return `${GAME_COLOR_VAR[c]} ${from}% ${to}%`
    }).join(', ')
    return `linear-gradient(90deg, ${stops})`
  }
  return GAME_COLOR_VAR[color]
}

export function ColorBars({ rows }: ColorBarsProps) {
  const max = Math.max(...rows.map((r) => r.presence), 0)
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => (
        <li
          key={row.color}
          className="grid grid-cols-[5.5rem_1fr_4.5rem] items-center gap-3 text-sm sm:grid-cols-[6.5rem_1fr_5rem]"
        >
          <span className="text-tinta-2">{COLOR_LABELS[row.color]}</span>
          <span className="h-3 rounded-sm bg-linea/50" aria-hidden>
            <span
              className="block h-full rounded-sm shadow-[inset_0_0_0_1px_rgb(255_255_255/0.22)]"
              style={{
                width: `${max > 0 ? Math.max(1, (row.presence / max) * 100) : 0}%`,
                background: fillFor(row.color),
              }}
            />
          </span>
          <span className="text-right tabular-nums" title={plural(row.appearances, 'puesto')}>
            {formatPercent(row.presence)}
          </span>
        </li>
      ))}
    </ul>
  )
}
