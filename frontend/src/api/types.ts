/**
 * Tipos del contrato de la API (PLAN.md §6 + modelos de la Fase 1).
 *
 * Son PROVISORIOS: están escritos a mano para poder construir la interfaz
 * antes de que exista la API. En la Fase 4 se reemplazan por los tipos que
 * genera openapi-typescript a partir de /api/schema/, y si algún nombre no
 * coincide, TypeScript te va a marcar exactamente dónde ajustar.
 *
 * Convención: los nombres de campos van en snake_case, igual que en Django,
 * para que el JSON de la API calce sin transformar nada.
 */

/** Los 7 colores del juego. El valor es el que guarda la tabla Color. */
export type ColorName = 'Red' | 'Blue' | 'Yellow' | 'Green' | 'Black' | 'Purple' | 'White'

/** Valores de Tournament.EventType en Django (lo que se guarda en la BD). */
export type EventType =
  | 'store'
  | 'evo_cup'
  | 'regional'
  | 'finals'
  | 'casual'
  | 'regulation_battle'

export type TournamentStatus = 'pending' | 'approved' | 'rejected'

/** Valores de Country.Region en Django. La región sale del país: no se elige aparte. */
export type Region = 'south_america' | 'north_america' | 'europe' | 'asia' | 'oceania' | 'africa'

/** País donde se jugó un torneo (ADR 0004: el país va en el torneo, no en la tienda). */
export interface Country {
  id: number
  /** Código ISO 3166-1 de 2 letras: "CL", "JP". La API lo usa para identificar el país. */
  code: string
  name: string
  region: Region
}

export interface Store {
  id: number
  name: string
  city: string
}

/**
 * Una edición (set de booster). Define el formato de juego: un torneo se
 * juega con las cartas disponibles hasta la última edición lanzada.
 */
export interface Edition {
  id: number
  /** Código oficial, p. ej. "BT-26". */
  code: string
  /** Nombre del set, p. ej. "Timeless Bonds". */
  name: string
  /** "bt-26": se usa en las URLs y en los filtros. */
  slug: string
  /** Lanzamiento en inglés ("AAAA-MM-DD"). Desde ese día rige el formato. */
  release_date: string
}

export interface Archetype {
  id: number
  name: string
  slug: string
  colors: ColorName[]
  /** Número de la carta clave con la que se reconoce el mazo, p. ej. "BT26-082". Puede estar vacío. */
  key_card: string
  /** Imagen de la carta clave. null mientras no se haya cargado: la interfaz muestra un marcador. */
  image_url: string | null
}

/** Un mazo tal como aparece en un puesto: arquetipo conocido o rogue. */
export interface DeckRef {
  archetype: Archetype | null
  /** Vacío si el deck es un arquetipo conocido. */
  rogue_name: string
}

export interface Placement extends DeckRef {
  position: number
  /** Opcional: vacío si no se sabe o el jugador no quiere aparecer. */
  player_name: string
  decklist_url: string
}

export interface TournamentListItem {
  id: number
  store: Store
  /** Dónde se jugó. Bandai, por ejemplo, organiza eventos en varios países. */
  country: Country
  /** Fecha ISO, "AAAA-MM-DD". */
  date: string
  /** Edición vigente cuando se jugó (el formato de juego). */
  edition: Edition
  /** Tipo de evento (Store Tournament, Evo-Cup...). */
  event_type: EventType
  participants: number
  /** Cantidad de puestos reportados: 4, 8 o 16. */
  top_size: number
  /** Los 4 primeros puestos, para mostrar el torneo sin pedir el detalle. */
  top4: Placement[]
}

export interface TournamentDetail extends TournamentListItem {
  placements: Placement[]
}

/** Respuesta paginada de DRF (PageNumberPagination). */
export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

/** Filtros de /api/tournaments/. Todos opcionales. */
export interface TournamentFilters {
  /** Slug de la edición ("bt-26"). */
  edition?: string
  event_type?: EventType
  store?: number
  /** Slug del arquetipo. */
  archetype?: string
  date_from?: string
  date_to?: string
  page?: number
}

/** Filtros compartidos por los endpoints de /api/stats/. */
export interface StatsFilters {
  /** Slug de la edición. Sin edición = todas. */
  edition?: string
  event_type?: EventType
  store?: number
  date_from?: string
  date_to?: string
}

/** Una fila de /api/stats/meta/. */
export interface MetaRow {
  archetype: Archetype
  /** Puestos de top que ocupó en el rango filtrado. */
  appearances: number
  /** Cantidad de 1° lugares. */
  wins: number
  /** appearances ÷ total_slots (0 a 1). */
  presence: number
  /** wins ÷ appearances (0 a 1). */
  conversion: number
  /** Mejor posición alcanzada en el rango filtrado (1 = ganó al menos una vez). */
  best_finish: number
}

export interface MetaStats {
  tournaments: number
  /** Total de puestos de top en el rango: el denominador de "presencia". */
  total_slots: number
  rows: MetaRow[]
  /** Los decks rogue se informan aparte, sin arquetipo. */
  rogue: { appearances: number; wins: number; presence: number }
}

/** Presencia de un arquetipo dentro de una edición. */
export interface EditionPoint {
  /** Slug de la edición. */
  edition: string
  appearances: number
  /** Presencia en top dentro de esa edición (0 a 1). */
  presence: number
}

/**
 * /api/stats/trend/ — presencia por edición de TODOS los arquetipos.
 * Ignora los filtros de edición y de fechas (justamente compara
 * ediciones completas); respeta tipo de torneo y tienda.
 */
export interface TrendStats {
  /** Ediciones con torneos, de la más antigua a la más nueva. */
  editions: Edition[]
  /** Ordenadas por apariciones totales, de más a menos. */
  series: { archetype: Archetype; points: EditionPoint[] }[]
}

/** Mono y Dual suman a cada uno de sus colores; 3 o más colores van a "Multicolor". */
export type ColorBucket = ColorName | 'Multicolor'

export interface ColorStat {
  color: ColorBucket
  appearances: number
  /** appearances ÷ total de puestos (por eso la suma puede pasar de 100 %). */
  presence: number
}

export interface ColorStats {
  total_slots: number
  /** Puestos rogue: no tienen colores registrados y no entran al gráfico. */
  rogue_slots: number
  rows: ColorStat[]
}

export type FinishBucket = '1°' | '2°' | '3°–4°' | '5°–8°' | '9°–16°'

export interface ArchetypeResult {
  tournament: TournamentListItem
  position: number
  player_name: string
  decklist_url: string
}

/** /api/archetypes/{slug}/stats/ */
export interface ArchetypeStats {
  archetype: Archetype
  appearances: number
  wins: number
  presence: number
  conversion: number
  /** Mejor posición alcanzada, o null si nunca llegó al top en el rango. */
  best_finish: number | null
  finishes: { bucket: FinishBucket; count: number }[]
  /** Presencia en cada edición (ignora el filtro de edición, como /stats/trend/). */
  by_edition: EditionPoint[]
  recent: ArchetypeResult[]
}

/** Cuerpo del POST /api/tournaments/ (torneo + top en una sola petición). */
export interface TournamentCreate {
  store: number
  /**
   * Código ISO del país ("CL"), no su id: así el formulario puede proponer
   * Chile sin conocer los ids de la BD (en DRF, SlugRelatedField con slug_field="code").
   */
  country: string
  date: string
  /** id de la edición. */
  edition: number
  event_type: EventType
  participants: number
  placements: {
    position: number
    player_name: string
    /** id del arquetipo, o null si es rogue. */
    archetype: number | null
    rogue_name: string
    decklist_url: string
  }[]
}

/** Lo que responde la API al crear: el torneo queda pendiente de aprobación. */
export interface TournamentCreated {
  id: number
  status: TournamentStatus
}

/**
 * La "forma" de la API que usa el frontend. Hoy la implementa mockApi;
 * en la Fase 4 la implementa un cliente HTTP real con las mismas firmas,
 * y ninguna página tiene que cambiar.
 */
export interface Api {
  listTournaments(filters: TournamentFilters): Promise<Paginated<TournamentListItem>>
  getTournament(id: number): Promise<TournamentDetail>
  createTournament(body: TournamentCreate): Promise<TournamentCreated>
  listStores(): Promise<Store[]>
  listArchetypes(): Promise<Archetype[]>
  listCountries(): Promise<Country[]>
  /** Todas las ediciones, incluida la próxima si ya está anunciada. */
  listEditions(): Promise<Edition[]>
  getMetaStats(filters: StatsFilters): Promise<MetaStats>
  getTrendStats(filters: StatsFilters): Promise<TrendStats>
  getColorStats(filters: StatsFilters): Promise<ColorStats>
  getArchetypeStats(slug: string, filters: StatsFilters): Promise<ArchetypeStats>
}

/** Error con el código HTTP, para distinguir 404 de 500 en la interfaz. */
export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}
