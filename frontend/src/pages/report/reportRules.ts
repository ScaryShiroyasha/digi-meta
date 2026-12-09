/**
 * Reglas del formulario de reporte (docs/modelo-datos.md → "Reglas de validación").
 *
 * IMPORTANTE: estas validaciones son para darle una respuesta rápida al
 * usuario. La validación que de verdad protege los datos es la del servidor
 * (serializer + restricciones de la BD); ésta la puede saltar cualquiera.
 *
 * Son funciones puras (sin React) para poder testearlas por separado.
 * Cada una devuelve `true` si el valor es válido o el mensaje de error,
 * que es justo lo que espera `validate` de react-hook-form.
 */
import type { Edition, TournamentCreate, TournamentFormat } from '@/api/types'
import { formatDay } from '@/lib/dates'

export const TOP_SIZES = [4, 8, 16] as const
export type TopSize = (typeof TOP_SIZES)[number]

/** Mínimo de participantes: el mismo CheckConstraint del modelo Tournament. */
export const MIN_PARTICIPANTS = 4

export interface PlacementValues {
  position: number
  player_name: string
  /** id del arquetipo como string (así lo entrega un <select>), o "" si no hay. */
  archetype: string
  is_rogue: boolean
  rogue_name: string
  decklist_url: string
}

export interface ReportFormValues {
  store: string
  date: string
  /** id de la edición como string (así lo entrega un <select>). */
  edition: string
  format: TournamentFormat | ''
  participants: string
  top_size: TopSize
  placements: PlacementValues[]
}

export function emptyPlacement(position: number): PlacementValues {
  return { position, player_name: '', archetype: '', is_rogue: false, rogue_name: '', decklist_url: '' }
}

export function defaultValues(): ReportFormValues {
  return {
    store: '',
    date: '',
    edition: '',
    format: '',
    participants: '',
    top_size: 4,
    placements: [1, 2, 3, 4].map(emptyPlacement),
  }
}

export function validateDate(date: string, today: string): true | string {
  if (!date) return 'Indica la fecha del torneo.'
  if (date > today) return 'La fecha no puede ser futura.'
  return true
}

/** La edición tiene que existir y haber salido a más tardar el día del torneo. */
export function validateEdition(editionId: string, date: string, editions: Edition[]): true | string {
  if (!editionId) return 'Elige la edición (el formato) que se jugó.'
  const edition = editions.find((e) => String(e.id) === editionId)
  if (!edition) return 'Esa edición no existe.'
  if (date && edition.release_date > date) {
    return `${edition.code} salió el ${formatDay(edition.release_date)}: no puede ser el formato de un torneo del ${formatDay(date)}.`
  }
  return true
}

export function validateParticipants(value: string, topSize: TopSize): true | string {
  if (!value) return 'Indica cuántos jugadores participaron.'
  const n = Number(value)
  if (!Number.isInteger(n)) return 'Debe ser un número entero.'
  if (n < MIN_PARTICIPANTS) return `Un torneo tiene al menos ${MIN_PARTICIPANTS} jugadores.`
  if (n < topSize) return `Con ${n} jugadores no puede haber un top ${topSize}.`
  return true
}

export function validateDeck(placement: PlacementValues): true | string {
  if (placement.is_rogue) {
    return placement.rogue_name.trim() ? true : 'Escribe el nombre del deck rogue.'
  }
  return placement.archetype ? true : 'Elige el arquetipo, o márcalo como rogue.'
}

export function validateDecklistUrl(url: string): true | string {
  if (!url.trim()) return true // es opcional
  try {
    const parsed = new URL(url.trim())
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
      ? true
      : 'El link debe empezar con https://'
  } catch {
    return 'No parece un link válido. Cópialo completo, con https://'
  }
}

/**
 * Pasa los valores del formulario al cuerpo que espera la API.
 * Aquí se aplica la regla "rogue XOR arquetipo": se manda uno y el otro vacío.
 */
export function toPayload(values: ReportFormValues): TournamentCreate {
  return {
    store: Number(values.store),
    date: values.date,
    edition: Number(values.edition),
    format: values.format as TournamentFormat,
    participants: Number(values.participants),
    placements: values.placements.map((p) => ({
      position: p.position,
      player_name: p.player_name.trim(),
      archetype: p.is_rogue ? null : Number(p.archetype),
      rogue_name: p.is_rogue ? p.rogue_name.trim() : '',
      decklist_url: p.decklist_url.trim(),
    })),
  }
}
