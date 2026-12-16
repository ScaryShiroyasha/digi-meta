/**
 * Textos para mostrar. La API devuelve valores ("evo_cup", "Red");
 * la interfaz muestra etiquetas ("Evo-Cup", "Rojo").
 */
import type { ColorBucket, EventType, Region } from '@/api/types'

/** Mismas etiquetas que Tournament.EventType en Django. */
export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  store: 'Store Tournament',
  evo_cup: 'Evo-Cup',
  regional: 'Regional',
  finals: 'Finals',
  casual: 'Casual',
  regulation_battle: 'Regulation Battle',
}

export const EVENT_TYPES = Object.keys(EVENT_TYPE_LABELS) as EventType[]

export function isEventType(value: string | null): value is EventType {
  return value !== null && value in EVENT_TYPE_LABELS
}

/** Mismas etiquetas que Country.Region en Django, en el orden en que se muestran. */
export const REGION_LABELS: Record<Region, string> = {
  south_america: 'América del Sur',
  north_america: 'América del Norte y Central',
  europe: 'Europa',
  asia: 'Asia',
  oceania: 'Oceanía',
  africa: 'África',
}

export const REGIONS = Object.keys(REGION_LABELS) as Region[]

export const COLOR_LABELS: Record<ColorBucket, string> = {
  Red: 'Rojo',
  Blue: 'Azul',
  Yellow: 'Amarillo',
  Green: 'Verde',
  Black: 'Negro',
  Purple: 'Morado',
  White: 'Blanco',
  Multicolor: 'Multicolor',
}

/** Categoría calculada, igual que Archetype.category_color en Django. */
export function colorCategory(colorCount: number): string {
  if (colorCount === 0) return 'Sin color'
  if (colorCount === 1) return 'Mono'
  if (colorCount === 2) return 'Dual'
  return 'Multicolor'
}

const percent = new Intl.NumberFormat('es-CL', { style: 'percent', maximumFractionDigits: 1 })
const integer = new Intl.NumberFormat('es-CL')

/** 0.1234 → "12,3 %" */
export function formatPercent(value: number): string {
  return percent.format(value)
}

const points = new Intl.NumberFormat('es-CL', {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
  signDisplay: 'exceptZero',
})

/** Diferencia de proporciones en puntos porcentuales: 0.052 → "+5,2 pp". */
export function formatPoints(delta: number): string {
  return `${points.format(delta * 100)} pp`
}

/** 1234 → "1.234" */
export function formatInt(value: number): string {
  return integer.format(value)
}

/** "1 torneo" / "3 torneos" */
export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${formatInt(count)} ${count === 1 ? singular : pluralForm}`
}
