/** Clases de los botones, compartidas por <Button>, <ButtonLink> y links con aspecto de botón. */
export type Variant = 'primary' | 'secondary' | 'ghost'
export type Size = 'sm' | 'md'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-acento font-semibold text-noche hover:bg-acento-2 disabled:bg-tinta-3',
  secondary: 'border border-linea-2 bg-panel text-tinta hover:border-tinta-3 hover:bg-panel-2',
  ghost: 'text-tinta-2 hover:text-tinta hover:bg-panel-2',
}

const SIZES: Record<Size, string> = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
}

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', extra = '') {
  return `inline-flex items-center justify-center rounded-md font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${extra}`
}
