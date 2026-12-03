/** Barras horizontales simples para conteos (p. ej. resultados por posición). */
import { formatInt } from '@/lib/labels'

interface CountBarsProps {
  rows: { label: string; count: number }[]
}

export function CountBars({ rows }: CountBarsProps) {
  const max = Math.max(...rows.map((r) => r.count), 0)
  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map((row) => (
        <li key={row.label} className="grid grid-cols-[3.5rem_1fr_2.5rem] items-center gap-3 text-sm">
          <span className="text-tinta-2">{row.label}</span>
          <span className="h-2 rounded-full bg-linea/50" aria-hidden>
            <span
              className="block h-full rounded-full bg-tinta-2"
              style={{ width: `${max > 0 ? (row.count / max) * 100 : 0}%` }}
            />
          </span>
          <span className="text-right tabular-nums">{formatInt(row.count)}</span>
        </li>
      ))}
    </ul>
  )
}
