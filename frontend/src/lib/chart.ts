/** Redondea hacia arriba a un múltiplo "lindo" de 5 % para el tope del eje Y. */
export function niceMax(value: number): number {
  if (value <= 0) return 0.05
  return Math.ceil(Math.round(value * 10000) / 500) * 0.05
}

/**
 * Saca el mes en curso de una serie mensual: un mes a medias (con 1 o 2
 * torneos) da picos que no significan nada. Se muestra cuando termina.
 */
export function completeMonths<T extends { month: string }>(points: T[], today: string): T[] {
  const current = today.slice(0, 7)
  return points.filter((p) => p.month < current)
}

/** Lo mismo, para una lista de meses "AAAA-MM". */
export function completeMonthList(months: string[], today: string): string[] {
  const current = today.slice(0, 7)
  return months.filter((m) => m < current)
}
