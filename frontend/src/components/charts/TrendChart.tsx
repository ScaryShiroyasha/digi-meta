/**
 * Línea de presencia en top a lo largo de las ediciones (Recharts). Se usa
 * en dos tamaños:
 *  - mini, en la grilla de "small multiples" del dashboard;
 *  - normal, en la ficha de un arquetipo.
 *
 * Reglas de diseño (gráficos que no mienten):
 *  - un solo eje Y que parte en 0, compartido entre los mini gráficos
 *    (`yMax`) para que se puedan comparar entre sí;
 *  - líneas rectas entre puntos: con pocas ediciones, una curva inventaría
 *    valores intermedios;
 *  - la edición en curso va con un punto hueco: sus datos todavía cambian;
 *  - el tooltip agrega detalle, pero los valores también están en texto o tabla.
 */
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { DotItemDotProps, TooltipContentProps } from 'recharts'
import type { ChartPoint } from '@/lib/chart'
import { formatPercent, plural } from '@/lib/labels'

// Recharts dibuja SVG y no lee clases de Tailwind: usamos las variables CSS del tema.
const INK = 'var(--color-acento)'
const INK_3 = 'var(--color-tinta-3)'
const GRID = 'var(--color-linea)'
const AXIS = 'var(--color-linea-2)'
const SURFACE = 'var(--color-panel)'

interface TrendChartProps {
  points: ChartPoint[]
  yMax: number
  height?: number
  compact?: boolean
}

function TrendTooltip({ active, payload }: TooltipContentProps) {
  const point = payload?.[0]?.payload as ChartPoint | undefined
  if (!active || !point) return null
  return (
    <div className="rounded-md border border-linea-2 bg-panel-2 px-3 py-2 text-xs shadow-lg shadow-black/30">
      <p className="text-tinta-2">
        {point.title}
        {point.partial && ' (en curso)'}
      </p>
      <p className="mt-0.5 font-medium text-tinta">{formatPercent(point.presence)} del top</p>
      <p className="text-tinta-3">{plural(point.appearances, 'puesto')}</p>
    </div>
  )
}

/** Punto lleno, o hueco si el período sigue abierto. */
function PointDot({ cx, cy, payload, index }: DotItemDotProps) {
  if (cx == null || cy == null) return null
  const partial = (payload as ChartPoint).partial
  return (
    <circle
      key={index}
      cx={cx}
      cy={cy}
      r={3}
      fill={partial ? SURFACE : INK}
      stroke={INK}
      strokeWidth={partial ? 1.5 : 0}
    />
  )
}

export function TrendChart({ points, yMax, height = 220, compact = false }: TrendChartProps) {
  const ticks = compact ? [0, yMax] : [0, yMax / 2, yMax]
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart
        data={points}
        margin={{ top: 8, right: compact ? 10 : 16, bottom: 0, left: 0 }}
        accessibilityLayer
      >
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis
          dataKey="label"
          tick={{ fill: INK_3, fontSize: compact ? 10 : 12 }}
          tickLine={false}
          axisLine={{ stroke: AXIS }}
          interval={0}
          padding={{ left: 12, right: 4 }}
        />
        <YAxis
          domain={[0, yMax]}
          ticks={ticks}
          tickFormatter={(v: number) => formatPercent(v)}
          tick={{ fill: INK_3, fontSize: compact ? 10 : 12 }}
          tickLine={false}
          axisLine={false}
          width={compact ? 38 : 48}
        />
        <Tooltip content={TrendTooltip} cursor={{ stroke: AXIS }} isAnimationActive={false} />
        <Line
          type="linear"
          dataKey="presence"
          stroke={INK}
          strokeWidth={2}
          dot={PointDot}
          activeDot={{ r: 4, fill: INK, stroke: SURFACE, strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
