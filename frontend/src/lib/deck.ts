/**
 * Iniciales para el marcador de un mazo sin imagen:
 * "Blue Flare" → "BF", "MirageGaogamon" → "MG", "Hudiemon" → "HU".
 */
export function deckInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  const word = words[0] ?? ''
  // Una palabra con mayúsculas internas (camelCase): usa esas mayúsculas.
  const capitals = word.match(/[A-ZÁÉÍÓÚÑ]/g) ?? []
  if (capitals.length >= 2) return (capitals[0] + capitals[1]).toUpperCase()
  return word.slice(0, 2).toUpperCase() || '?'
}
