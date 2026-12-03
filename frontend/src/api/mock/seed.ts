/**
 * Catálogos de demostración: tiendas y arquetipos.
 *
 * Las tiendas son inventadas. Los nombres y colores de los arquetipos son
 * ilustrativos: los datos reales los vas a cargar tú desde el admin de Django.
 */
import type { Archetype, ColorName, Store } from '../types'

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

interface ArchetypeSeed {
  name: string
  colors: ColorName[]
  /**
   * Popularidad al inicio y al final del período de 8 meses. El generador
   * interpola entre ambas para que la tendencia mensual tenga forma.
   */
  popularity: [start: number, end: number]
  /** Qué tan bien convierte a victoria (1 = promedio). */
  strength: number
}

const ARCHETYPE_SEEDS: ArchetypeSeed[] = [
  { name: 'Imperialdramon', colors: ['Blue', 'Green'], popularity: [4, 13], strength: 1.35 },
  { name: 'Blue Flare', colors: ['Blue', 'Yellow'], popularity: [12, 6], strength: 1.1 },
  { name: 'Royal Knights', colors: ['Red', 'Blue', 'White'], popularity: [8, 9], strength: 1.2 },
  { name: 'Mastemon', colors: ['Yellow', 'Purple'], popularity: [9, 7], strength: 1.05 },
  { name: 'Jesmon', colors: ['Red'], popularity: [7, 8], strength: 1.0 },
  { name: 'Hudiemon', colors: ['Green'], popularity: [3, 7], strength: 1.1 },
  { name: 'Beelzemon', colors: ['Purple'], popularity: [6, 6], strength: 0.95 },
  { name: 'Gallantmon', colors: ['Red'], popularity: [6, 3], strength: 0.9 },
  { name: 'Omnimon', colors: ['White'], popularity: [2, 6], strength: 1.15 },
  { name: 'Numemon', colors: ['Yellow'], popularity: [5, 3], strength: 0.85 },
  { name: 'Leviamon', colors: ['Purple', 'Black'], popularity: [5, 4], strength: 0.9 },
  { name: 'Machinedramon', colors: ['Black'], popularity: [4, 5], strength: 1.0 },
  { name: 'Ulforce Veedramon', colors: ['Blue'], popularity: [5, 2], strength: 0.85 },
  { name: 'Sakuyamon', colors: ['Yellow'], popularity: [3, 3], strength: 0.9 },
  { name: 'Bloomlordmon', colors: ['Green'], popularity: [3, 2], strength: 0.8 },
  { name: 'Eosmon', colors: ['Black'], popularity: [2, 3], strength: 0.9 },
  { name: 'MirageGaogamon', colors: ['Blue'], popularity: [2, 1], strength: 0.8 },
]

/** "Blue Flare" → "blue-flare", igual que slugify() de Django. */
export function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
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
    popularity: seed.popularity,
    strength: seed.strength,
  }))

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
