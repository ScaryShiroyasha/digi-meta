/**
 * Catálogos de demostración: tiendas y arquetipos.
 *
 * Las tiendas son inventadas. Los nombres y colores de los arquetipos son
 * ilustrativos: los datos reales los vas a cargar tú desde el admin de Django.
 */
import type { Archetype, ColorName, Country, Edition, Store } from '../types'

/**
 * Los mismos países que carga la migración de datos del backend (código ISO,
 * nombre y región). Por ahora todos los torneos de la demo son de Chile.
 */
export const COUNTRIES: Country[] = [
  { id: 1, code: 'CL', name: 'Chile', region: 'south_america' },
  { id: 2, code: 'AR', name: 'Argentina', region: 'south_america' },
  { id: 3, code: 'BR', name: 'Brasil', region: 'south_america' },
  { id: 4, code: 'PE', name: 'Perú', region: 'south_america' },
  { id: 5, code: 'CO', name: 'Colombia', region: 'south_america' },
  { id: 6, code: 'MX', name: 'México', region: 'north_america' },
  { id: 7, code: 'US', name: 'Estados Unidos', region: 'north_america' },
  { id: 8, code: 'CA', name: 'Canadá', region: 'north_america' },
  { id: 9, code: 'ES', name: 'España', region: 'europe' },
  { id: 10, code: 'FR', name: 'Francia', region: 'europe' },
  { id: 11, code: 'DE', name: 'Alemania', region: 'europe' },
  { id: 12, code: 'IT', name: 'Italia', region: 'europe' },
  { id: 13, code: 'GB', name: 'Reino Unido', region: 'europe' },
  { id: 14, code: 'JP', name: 'Japón', region: 'asia' },
  { id: 15, code: 'CN', name: 'China', region: 'asia' },
  { id: 16, code: 'KR', name: 'Corea del Sur', region: 'asia' },
  { id: 17, code: 'SG', name: 'Singapur', region: 'asia' },
  { id: 18, code: 'PH', name: 'Filipinas', region: 'asia' },
  { id: 19, code: 'AU', name: 'Australia', region: 'oceania' },
]

export const CHILE = COUNTRIES[0]

export const STORES: Store[] = [
  { id: 1, name: 'La Guarida TCG', city: 'Santiago' },
  { id: 2, name: 'Portal Lúdico', city: 'Santiago' },
  { id: 3, name: 'Card Lab Ñuñoa', city: 'Santiago' },
  { id: 4, name: 'Dado Rojo', city: 'Valparaíso' },
  { id: 5, name: 'El Rincón del Tamer', city: 'Viña del Mar' },
  { id: 6, name: 'Nexo Juegos', city: 'Concepción' },
  { id: 7, name: 'Búnker Games', city: 'Temuco' },
]

/** Peso relativo de cada tienda: cuántos torneos organiza. */
export const STORE_WEIGHTS: Record<number, number> = { 1: 6, 2: 5, 3: 4, 4: 3, 5: 2, 6: 3, 7: 1 }

/**
 * Ediciones reales con su fecha de lanzamiento en inglés (sitio oficial de
 * Bandai). BT-27 sale el 11 de diciembre de 2026: está anunciada, pero
 * mientras no llegue esa fecha no tiene torneos ni aparece en los filtros.
 */
export const EDITIONS: Edition[] = [
  { id: 1, code: 'BT-24', name: 'Time Stranger', slug: 'bt-24', release_date: '2026-01-23' },
  { id: 2, code: 'BT-25', name: 'Dual Revolution', slug: 'bt-25', release_date: '2026-05-22' },
  { id: 3, code: 'BT-26', name: 'Timeless Bonds', slug: 'bt-26', release_date: '2026-09-04' },
  { id: 4, code: 'BT-27', name: 'Ignition of X', slug: 'bt-27', release_date: '2026-12-11' },
]

interface ArchetypeSeed {
  name: string
  colors: ColorName[]
  /**
   * Popularidad en cada edición, en el orden de EDITIONS (BT-24, BT-25,
   * BT-26...). 0 = el mazo todavía no existe en ese formato. Si faltan
   * valores (ediciones futuras), se repite el último.
   */
  popularity: number[]
  /** Qué tan bien convierte a victoria (1 = promedio). */
  strength: number
}

/**
 * La historia que cuentan los datos de prueba (para que la comparación
 * entre ediciones tenga algo que mostrar):
 *  - BT-25 trae Data Squad y Glowing Dawn; BT-26 trae Chronomon.
 *  - Imperialdramon sube edición a edición; Blue Flare, Gallantmon y
 *    Ulforce Veedramon se caen del meta.
 */
const ARCHETYPE_SEEDS: ArchetypeSeed[] = [
  { name: 'Imperialdramon', colors: ['Blue', 'Green'], popularity: [4, 9, 13], strength: 1.35 },
  { name: 'Data Squad', colors: ['Red', 'Blue', 'Green'], popularity: [0, 11, 12], strength: 1.2 },
  { name: 'Chronomon', colors: ['Black', 'Purple'], popularity: [0, 0, 10], strength: 1.15 },
  { name: 'Royal Knights', colors: ['Red', 'Blue', 'White'], popularity: [8, 8, 9], strength: 1.2 },
  { name: 'Glowing Dawn', colors: ['Red', 'Yellow'], popularity: [0, 8, 7], strength: 1.05 },
  { name: 'Hudiemon', colors: ['Green'], popularity: [3, 5, 7], strength: 1.1 },
  { name: 'Mastemon', colors: ['Yellow', 'Purple'], popularity: [10, 8, 5], strength: 1.05 },
  { name: 'Omnimon', colors: ['White'], popularity: [2, 4, 6], strength: 1.15 },
  { name: 'Beelzemon', colors: ['Purple'], popularity: [6, 6, 6], strength: 0.95 },
  { name: 'Jesmon', colors: ['Red'], popularity: [6, 6, 5], strength: 1.0 },
  { name: 'Machinedramon', colors: ['Black'], popularity: [4, 4, 5], strength: 1.0 },
  { name: 'Merukimon', colors: ['Green'], popularity: [6, 7, 4], strength: 1.0 },
  { name: 'Blue Flare', colors: ['Blue', 'Yellow'], popularity: [12, 8, 2], strength: 1.1 },
  { name: 'Leviamon', colors: ['Purple', 'Black'], popularity: [5, 4, 3], strength: 0.9 },
  { name: 'Eosmon', colors: ['Black'], popularity: [2, 2, 3], strength: 0.9 },
  { name: 'Sakuyamon', colors: ['Yellow'], popularity: [3, 3, 2], strength: 0.9 },
  { name: 'Gallantmon', colors: ['Red'], popularity: [7, 4, 1], strength: 0.9 },
  { name: 'Ulforce Veedramon', colors: ['Blue'], popularity: [7, 3, 1], strength: 0.85 },
  { name: 'Numemon', colors: ['Yellow'], popularity: [6, 3, 1], strength: 0.85 },
  { name: 'Bloomlordmon', colors: ['Green'], popularity: [3, 2, 1], strength: 0.8 },
  { name: 'MirageGaogamon', colors: ['Blue'], popularity: [3, 2, 1], strength: 0.8 },
]

/** Popularidad de un mazo en la edición número `editionIndex` (0 = BT-24). */
export function popularityIn(seed: Pick<ArchetypeSeed, 'popularity'>, editionIndex: number) {
  const { popularity } = seed
  return popularity[Math.min(editionIndex, popularity.length - 1)] ?? 0
}

/** "Blue Flare" → "blue-flare", igual que slugify() de Django. */
export function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export const ARCHETYPES: (Archetype & Pick<ArchetypeSeed, 'popularity' | 'strength'>)[] =
  ARCHETYPE_SEEDS.map((seed, index) => ({
    id: index + 1,
    name: seed.name,
    slug: slugify(seed.name),
    colors: seed.colors,
    // Sin imágenes en la demo: la interfaz muestra el marcador con
    // colores e iniciales. Los datos reales los cargas en el admin.
    key_card: '',
    image_url: null,
    popularity: seed.popularity,
    strength: seed.strength,
  }))

/** El arquetipo tal como lo devuelve la API (sin los campos del generador). */
export function toPublicArchetype(a: (typeof ARCHETYPES)[number]): Archetype {
  const { id, name, slug, colors, key_card, image_url } = a
  return { id, name, slug, colors, key_card, image_url }
}

export const ROGUE_NAMES = [
  'Gammamon',
  'Dark Masters',
  'Sistermon',
  'Deva',
  'Appmon',
  'Puppetmon',
  'Rapidmon',
]

export const PLAYER_NAMES = [
  'Camila Rojas',
  'Matías González',
  'Valentina Muñoz',
  'Benjamín Soto',
  'Ignacia Contreras',
  'Tomás Fuentes',
  'Fernanda Silva',
  'Joaquín Pérez',
  'Martina Araya',
  'Vicente Morales',
  'Josefa Reyes',
  'Agustín Espinoza',
  'Catalina Vergara',
  'Diego Castillo',
  'Antonia Navarro',
  'Cristóbal Tapia',
  'Isidora Figueroa',
  'Maximiliano Bravo',
  'Florencia Sepúlveda',
  'Lucas Henríquez',
  'Emilia Carrasco',
  'Sebastián Lagos',
  'Renata Olivares',
  'Gaspar Cárdenas',
  'Trinidad Pizarro',
  'Martín Riquelme',
  'Javiera Salinas',
  'Felipe Gallardo',
]
