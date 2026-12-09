/**
 * Estado compartido entre la torta, su leyenda y la ficha de detalle.
 *
 *  - hovered: lo que está bajo el mouse (o con foco de teclado) en este momento.
 *  - pinned: lo que se fijó con clic o toque; se suelta con otro clic.
 *  - activeKey: lo que se resalta (hovered, o si no, pinned).
 *  - shownKey: lo que muestra la ficha; en reposo, el trozo más grande.
 */
import { useState } from 'react'
import type { ShareSlice } from '@/lib/share'

export function useSliceSelection<T extends ShareSlice>(slices: T[]) {
  const [hovered, setHovered] = useState<string | null>(null)
  const [pinned, setPinned] = useState<string | null>(null)

  // Si cambian los filtros, un trozo fijado puede dejar de existir: se ignora.
  const exists = (key: string | null) => key !== null && slices.some((s) => s.key === key)
  const validHovered = exists(hovered) ? hovered : null
  const validPinned = exists(pinned) ? pinned : null
  const activeKey = validHovered ?? validPinned
  const shownKey = activeKey ?? slices[0]?.key ?? null

  return {
    activeKey,
    pinnedKey: validPinned,
    shown: slices.find((s) => s.key === shownKey) ?? null,
    /** true cuando la ficha muestra el trozo por defecto (nadie eligió nada). */
    isDefault: activeKey === null,
    hover: setHovered,
    toggle: (key: string) => setPinned((current) => (current === key ? null : key)),
  }
}
