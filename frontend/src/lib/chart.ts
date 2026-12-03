/** Utilidades para los gráficos. */
import type { Edition, EditionPoint } from '@/api/types'

/** Un punto de una línea de tendencia (ver components/charts/TrendChart.tsx). */
export interface ChartPoint {
  /** Identificador único del punto (p. ej. el slug de la edición). */
  key: string
  /** Etiqueta corta del eje X ("BT-26"). */
  label: string
  /** Título del tooltip ("BT-26 Timeless Bonds"). */
  title: string
  presence: number
  appearances: number
  /** Período todavía abierto (la edición vigente): se dibuja hueco. */
  partial?: boolean
}

/** Redondea hacia arriba a un múltiplo "lindo" de 5 % para el tope del eje Y. */
export function niceMax(value: number): number {
  if (value <= 0) return 0.05
  return Math.ceil(Math.round(value * 10000) / 500) * 0.05
}

/**
 * Pasa la serie por edición de la API a puntos del gráfico. La edición
 * vigente queda marcada como "en curso" (`partial`).
 */
export function editionChartPoints(
  points: EditionPoint[],
  editions: Edition[],
  current: Edition | null,
): ChartPoint[] {
  return points.flatMap((point) => {
    const edition = editions.find((e) => e.slug === point.edition)
    if (!edition) return []
    return [
      {
        key: edition.slug,
        label: edition.code,
        title: `${edition.code} ${edition.name}`,
        presence: point.presence,
        appearances: point.appearances,
        partial: edition.id === current?.id,
      },
    ]
  })
}
