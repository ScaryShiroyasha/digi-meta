/**
 * Torta (dona) de participación: qué parte de los puestos de top ocupó cada mazo.
 *
 * Es SVG hecho a mano (geometría en lib/donut.ts) para poder:
 *  - rellenar cada trozo con la IMAGEN de la carta clave (un <pattern> con
 *    <image>) cuando la API la entregue, y mientras tanto con los colores del mazo;
 *  - resaltar el trozo bajo el mouse, atenuar el resto y avisarle a la página
 *    (onHover / onSelect), que muestra el detalle al lado.
 *
 * Accesibilidad: el gráfico en sí es una imagen (role="img"); la forma de
 * recorrerlo con teclado o lector de pantalla es la leyenda (ShareLegend),
 * que controla el mismo resaltado.
 */
import { useId } from 'react'
import type { ReactNode } from 'react'
import { GAME_COLOR_ORDER, GAME_COLOR_VAR } from '@/components/deck/gameColors'
import { donutArcs } from '@/lib/donut'
import { formatPercent } from '@/lib/labels'
import type { ShareSlice } from '@/lib/share'

const SIZE = 320
const OUTER = 150
const INNER = 88
/** Cuánto sale hacia afuera el trozo activo, en px del viewBox. */
const POP = 8

interface ShareDonutProps {
  slices: ShareSlice[]
  /** Trozo resaltado (bajo el mouse o fijado con clic); null = ninguno. */
  activeKey: string | null
  onHover: (key: string | null) => void
  /** Clic o toque: la página decide si lo fija o lo suelta. */
  onSelect: (key: string) => void
  /** Lo que se ve en el hueco del centro. */
  center: ReactNode
  /** Descripción del gráfico para lectores de pantalla. */
  label: string
  className?: string
}

/** Colores del mazo en el orden oficial; [] si no tiene (rogue u "Otros"). */
function sliceColors(slice: ShareSlice) {
  const colors = slice.deck?.archetype?.colors ?? []
  return [...colors].sort((a, b) => GAME_COLOR_ORDER.indexOf(a) - GAME_COLOR_ORDER.indexOf(b))
}

export function ShareDonut({
  slices,
  activeKey,
  onHover,
  onSelect,
  center,
  label,
  className = '',
}: ShareDonutProps) {
  // useId() trae caracteres que no sirven dentro de url(#...): los limpiamos.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const arcs = donutArcs(
    slices.map((s) => ({ key: s.key, value: s.value })),
    { cx: SIZE / 2, cy: SIZE / 2, outer: OUTER, inner: INNER, gap: 3, minLabelArc: 44 },
  )
  const byKey = new Map(slices.map((s) => [s.key, s]))

  // Un degradado por cada combinación de colores (dos mazos azul/verde comparten el mismo).
  const colorPatterns = new Map<string, string[]>()
  for (const slice of slices) {
    const colors = sliceColors(slice)
    if (colors.length > 0) colorPatterns.set(colors.join('-'), colors.map((c) => GAME_COLOR_VAR[c]))
  }

  function baseFill(slice: ShareSlice) {
    if (slice.kind === 'other') return 'var(--color-linea-2)'
    if (slice.kind === 'rogue' || sliceColors(slice).length === 0) return `url(#${uid}-rogue)`
    return `url(#${uid}-c-${sliceColors(slice).join('-')})`
  }

  return (
    <div className={`relative mx-auto aspect-square w-full ${className}`}>
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={label}
        className="size-full overflow-visible"
        onMouseLeave={() => onHover(null)}
      >
        <defs>
          {[...colorPatterns.entries()].map(([key, fills]) => (
            // Los colores del mazo en bloques diagonales, como el marcador de DeckArt:
            // un degradado con cortes duros (cada color ocupa su tramo, sin mezclarse).
            // objectBoundingBox = el degradado se ajusta a la caja de cada trozo.
            <linearGradient key={key} id={`${uid}-c-${key}`} x1={0} y1={0} x2={1} y2={1}>
              {fills.flatMap((fill, i) => [
                <stop key={`${i}a`} offset={i / fills.length} stopColor={fill} />,
                <stop key={`${i}b`} offset={(i + 1) / fills.length} stopColor={fill} />,
              ])}
            </linearGradient>
          ))}
          <pattern id={`${uid}-rogue`} patternUnits="userSpaceOnUse" width={8} height={8} patternTransform="rotate(45)">
            <rect width={8} height={8} fill="var(--color-panel-2)" />
            <rect width={4} height={8} fill="var(--color-linea-2)" />
          </pattern>
          {slices.map((slice) =>
            slice.deck?.archetype?.image_url ? (
              // La imagen de la carta clave cubre el trozo completo (como object-fit: cover).
              <pattern
                key={slice.key}
                id={`${uid}-img-${slice.key}`}
                patternContentUnits="objectBoundingBox"
                width={1}
                height={1}
              >
                <image
                  href={slice.deck.archetype.image_url}
                  width={1}
                  height={1}
                  preserveAspectRatio="xMidYMid slice"
                />
              </pattern>
            ) : null,
          )}
        </defs>

        {arcs.map((arc) => {
          const slice = byKey.get(arc.key)!
          const active = activeKey === arc.key
          const dimmed = activeKey !== null && !active
          const image = slice.deck?.archetype?.image_url
          return (
            <g
              key={arc.key}
              onMouseEnter={() => onHover(arc.key)}
              onClick={() => onSelect(arc.key)}
              className="cursor-pointer transition-[transform,opacity] duration-150 ease-out"
              style={{
                transform: active ? `translate(${arc.dirX * POP}px, ${arc.dirY * POP}px)` : undefined,
                opacity: dimmed ? 0.38 : 1,
              }}
            >
              <path d={arc.path} fill={baseFill(slice)} />
              {/* Velo oscuro sobre los colores: baja la saturación para que el % se lea encima. */}
              {slice.kind === 'archetype' && (
                <path d={arc.path} fill="var(--color-noche)" opacity={0.3} />
              )}
              {/* Si la imagen no carga, este trozo queda transparente y se ven los colores de abajo. */}
              {image && <path d={arc.path} fill={`url(#${uid}-img-${arc.key})`} />}
              {/* Borde sutil: hace visible un trozo negro sobre el fondo oscuro. */}
              <path
                d={arc.path}
                fill="none"
                stroke={active ? 'var(--color-acento)' : 'rgb(255 255 255 / 0.16)'}
                strokeWidth={active ? 2 : 1}
              />
              {arc.showLabel && (
                <text
                  x={arc.labelX}
                  y={arc.labelY}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="pointer-events-none fill-tinta font-cond text-[13px] font-semibold"
                  stroke="rgb(0 0 0 / 0.6)"
                  strokeWidth={3}
                  paintOrder="stroke"
                >
                  {formatPercent(slice.share)}
                </text>
              )}
            </g>
          )
        })}
      </svg>

      {/* El centro es HTML encima del SVG: así el texto usa las clases normales. */}
      <div
        className="pointer-events-none absolute inset-0 m-auto flex flex-col items-center justify-center text-center"
        style={{ width: `${((INNER * 2 - 24) / SIZE) * 100}%`, height: `${((INNER * 2 - 24) / SIZE) * 100}%` }}
      >
        {center}
      </div>
    </div>
  )
}
