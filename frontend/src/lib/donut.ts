/**
 * Geometría de la dona (torta con hueco), sin librerías: ángulos y paths SVG.
 *
 * Convenciones: el primer trozo empieza a las 12 y los trozos avanzan en
 * sentido horario. Los espacios entre trozos tienen el mismo ancho en
 * píxeles en el borde exterior y en el interior (por eso el ángulo del
 * espacio depende del radio).
 */

export interface DonutOptions {
  cx: number
  cy: number
  outer: number
  inner: number
  /** Ancho del espacio entre trozos, en px. */
  gap?: number
  /** Largo mínimo del arco (en px, al radio medio) para escribir el % adentro. */
  minLabelArc?: number
}

export interface Arc {
  key: string
  /** Ángulos en radianes, 0 = las 12, sentido horario. */
  start: number
  end: number
  mid: number
  path: string
  /** Dónde va el % dentro del trozo. */
  labelX: number
  labelY: number
  showLabel: boolean
  /** Dirección hacia afuera (vector unitario), para "sacar" el trozo activo. */
  dirX: number
  dirY: number
}

const TAU = Math.PI * 2

function point(cx: number, cy: number, r: number, angle: number) {
  return [cx + r * Math.sin(angle), cy - r * Math.cos(angle)] as const
}

const f = (n: number) => Math.round(n * 100) / 100

/** Path de un anillo completo (un solo trozo con el 100 %). */
function ringPath(cx: number, cy: number, outer: number, inner: number) {
  return [
    `M ${f(cx)} ${f(cy - outer)}`,
    `A ${outer} ${outer} 0 1 1 ${f(cx)} ${f(cy + outer)}`,
    `A ${outer} ${outer} 0 1 1 ${f(cx)} ${f(cy - outer)}`,
    `M ${f(cx)} ${f(cy - inner)}`,
    `A ${inner} ${inner} 0 1 0 ${f(cx)} ${f(cy + inner)}`,
    `A ${inner} ${inner} 0 1 0 ${f(cx)} ${f(cy - inner)}`,
    'Z',
  ].join(' ')
}

export function donutArcs(
  items: { key: string; value: number }[],
  { cx, cy, outer, inner, gap = 2, minLabelArc = 42 }: DonutOptions,
): Arc[] {
  const total = items.reduce((sum, item) => sum + Math.max(0, item.value), 0)
  if (total <= 0) return []
  const visible = items.filter((item) => item.value > 0)
  const midR = (outer + inner) / 2

  let cursor = 0
  return visible.map((item) => {
    const start = (cursor / total) * TAU
    cursor += item.value
    const end = (cursor / total) * TAU
    const mid = (start + end) / 2
    const [labelX, labelY] = point(cx, cy, midR, mid)
    const arc = {
      key: item.key,
      start,
      end,
      mid,
      labelX: f(labelX),
      labelY: f(labelY),
      showLabel: (end - start) * midR >= minLabelArc,
      dirX: Math.sin(mid),
      dirY: -Math.cos(mid),
    }

    if (visible.length === 1) return { ...arc, path: ringPath(cx, cy, outer, inner) }

    // Medio espacio a cada lado del trozo, convertido a ángulo en cada radio.
    const padOuter = gap / 2 / outer
    const padInner = gap / 2 / inner
    const o0 = start + padOuter
    const o1 = Math.max(o0, end - padOuter)
    // Si el trozo es tan angosto que el borde interior se cruza, termina en punta.
    const i0 = Math.min(start + padInner, mid)
    const i1 = Math.max(end - padInner, mid)
    const large = o1 - o0 > Math.PI ? 1 : 0
    const largeInner = i1 - i0 > Math.PI ? 1 : 0
    const [ox0, oy0] = point(cx, cy, outer, o0)
    const [ox1, oy1] = point(cx, cy, outer, o1)
    const [ix1, iy1] = point(cx, cy, inner, i1)
    const [ix0, iy0] = point(cx, cy, inner, i0)
    const path = [
      `M ${f(ox0)} ${f(oy0)}`,
      `A ${outer} ${outer} 0 ${large} 1 ${f(ox1)} ${f(oy1)}`,
      `L ${f(ix1)} ${f(iy1)}`,
      `A ${inner} ${inner} 0 ${largeInner} 0 ${f(ix0)} ${f(iy0)}`,
      'Z',
    ].join(' ')
    return { ...arc, path }
  })
}
