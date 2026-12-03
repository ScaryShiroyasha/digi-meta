/**
 * Estados de una consulta: cargando, vacío y error.
 * Regla de escritura: el error dice qué pasó y qué hacer; el vacío invita a actuar.
 */
import type { ReactNode } from 'react'
import { RotateCw, SearchX, TriangleAlert } from 'lucide-react'
import { ApiError } from '@/api/types'
import { Button } from './Button'

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`skeleton ${className}`} />
}

interface EmptyStateProps {
  title: string
  children?: ReactNode
  action?: ReactNode
}

export function EmptyState({ title, children, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed border-linea-2 px-6 py-10">
      <SearchX aria-hidden className="size-5 text-tinta-3" />
      <div className="max-w-prose">
        <p className="font-medium">{title}</p>
        {children && <p className="mt-1 text-sm text-tinta-2">{children}</p>}
      </div>
      {action}
    </div>
  )
}

interface ErrorStateProps {
  error: unknown
  onRetry?: () => void
}

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const notFound = error instanceof ApiError && error.status === 404
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-lg border border-linea-2 bg-panel px-6 py-8"
    >
      <TriangleAlert aria-hidden className="size-5 text-peligro" />
      <div className="max-w-prose">
        <p className="font-medium">
          {notFound ? 'No encontramos lo que buscas.' : 'No se pudieron cargar los datos.'}
        </p>
        <p className="mt-1 text-sm text-tinta-2">
          {notFound
            ? 'Puede que el enlace esté mal escrito o que el contenido aún no esté aprobado.'
            : 'Revisa tu conexión e inténtalo de nuevo.'}
        </p>
      </div>
      {onRetry && !notFound && (
        <Button variant="secondary" size="sm" onClick={onRetry} icon={<RotateCw className="size-3.5" />}>
          Reintentar
        </Button>
      )}
    </div>
  )
}
