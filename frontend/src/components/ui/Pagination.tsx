/**
 * Paginación "anterior / siguiente" con el rango visible ("13–24 de 96").
 * Recibe la respuesta paginada de DRF tal cual.
 */
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatInt } from '@/lib/labels'
import { Button } from './Button'

interface PaginationProps {
  page: number
  pageSize: number
  count: number
  hasNext: boolean
  hasPrevious: boolean
  onChange: (page: number) => void
}

export function Pagination({ page, pageSize, count, hasNext, hasPrevious, onChange }: PaginationProps) {
  if (count <= pageSize) return null
  const first = (page - 1) * pageSize + 1
  const last = Math.min(page * pageSize, count)
  return (
    <nav aria-label="Paginación" className="flex items-center justify-between gap-4 pt-4">
      <p className="text-sm text-tinta-2" aria-live="polite">
        {formatInt(first)}–{formatInt(last)} de {formatInt(count)}
      </p>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={!hasPrevious}
          onClick={() => onChange(page - 1)}
          icon={<ChevronLeft aria-hidden className="size-4" />}
        >
          Anterior
        </Button>
        <Button variant="secondary" size="sm" disabled={!hasNext} onClick={() => onChange(page + 1)}>
          Siguiente
          <ChevronRight aria-hidden className="size-4" />
        </Button>
      </div>
    </nav>
  )
}
