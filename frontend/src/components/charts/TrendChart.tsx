/**
 * Línea de presencia mensual (Recharts). Se usa en dos tamaños:
 *  - mini, en la grilla de "small multiples" del dashboard;
 *  - normal, en la ficha de un arquetipo.
 *
 * Reglas de diseño (gráficos que no mienten):
 *  - un solo eje Y que parte en 0, compartido entre los mini gráficos
 *    (`yMax`) para que se puedan comparar entre sí;
 *  - grilla y ejes en líneas finas que no compiten con el dato;
 *  - el tooltip agrega detalle, pero los valores también están en la tabla.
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
import type { TooltipContentProps } from 'recharts'
import type { TrendPoint } from '@/api/types'
import { formatMonthShort, formatMonthYear } from '@/lib/dates'
import { formatPercent, plural } from '@/lib/labels'

// Recharts dibuja SVG y no lee clases de Tailwind: usamos las variables CSS del tema.
const INK = 'var(--color-tinta)'
const INK_3 = 'var(--color-tinta-3)'
const GRID = 'var(--color-linea)'
const AXIS = 'var(--color-linea-2)'

interface TrendChartProps {
  points: TrendPoint[]
  yMax: number
  height?: number
  compact?: boolean
}

function TrendTooltip({ active, payload }: TooltipContentProps) {
  const point = payload?.[0]?.payload as TrendPoint | undefined
  if (!active || !point) return null
  return (
    <div className="rounded-md border border-linea-2 bg-panel-2 px-3 py-2 text-xs shadow-lg shadow-black/30">
      <p className="text-tinta-2 first-letter:uppercase">{formatMonthYear(point.month)}</p>
      <p className="mt-0.5 font-medium text-tinta">{formatPercent(point.presence)} del top</p>
      <p className="text-tinta-3">{plural(point.appearances, 'puesto')}</p>
    </div>
  )
}

export function TrendChart({ points, yMax, height = 220, compact = false }: TrendChartProps) {
  const ticks = compact ? [0, yMax] : [0, yMax / 2, yMax]
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart
        data={points}
        margin={{ top: 8, right: compact ? 4 : 12, bottom: 0, left: 0 }}
        accessibilityLayer
      >
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis
          dataKey="month"
          tickFormatter={formatMonthShort}
          tick={{ fill: INK_3, fontSize: compact ? 10 : 12 }}
          tickLine={false}
          axisLine={{ stroke: AXIS }}
          interval={compact ? 'preserveStartEnd' : 0}
          minTickGap={compact ? 12 : 4}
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
        {/* Líneas rectas entre meses (no curvas): con pocos puntos, una curva
            inventa valores entre un mes y otro. */}
        <Line
          type="linear"
          dataKey="presence"
          stroke={INK}
          strokeWidth={2}
          dot={points.length <= 12 ? { r: 2.5, fill: INK, stroke: 'none' } : false}
          activeDot={{ r: 4, fill: INK, stroke: 'var(--color-panel)', strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
