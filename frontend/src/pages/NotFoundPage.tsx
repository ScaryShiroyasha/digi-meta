import { isRouteErrorResponse, useRouteError } from 'react-router'
import { ButtonLink } from '@/components/ui/Button'
import { Wordmark } from '@/components/layout/Wordmark'

/** Ruta que no existe (dentro del layout). */
export function NotFoundPage() {
  return (
    <div className="flex max-w-xl flex-col items-start gap-4 py-10">
      <p className="font-dot text-5xl font-black text-tinta-3">404</p>
      <h1 className="text-2xl sm:text-3xl">Esta página no existe</h1>
      <p className="text-tinta-2">Revisa la dirección o vuelve a una de las secciones principales.</p>
      <div className="mt-2 flex flex-wrap gap-3">
        <ButtonLink to="/meta">Ver el meta</ButtonLink>
        <ButtonLink to="/torneos" variant="secondary">
          Ver torneos
        </ButtonLink>
      </div>
    </div>
  )
}

/**
 * Error inesperado al renderizar (un bug). Reemplaza toda la página, así que
 * no puede depender del layout.
 */
export function RouteErrorPage() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Error desconocido'
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center gap-4 px-6">
      <Wordmark />
      <h1 className="mt-6 text-2xl">Algo falló al mostrar esta página</h1>
      <p className="text-tinta-2">Recarga la página. Si vuelve a pasar, avísanos con este detalle:</p>
      <pre className="w-full overflow-x-auto rounded-md border border-linea bg-panel px-3 py-2 text-xs text-tinta-2">
        {message}
      </pre>
      <ButtonLink to="/">Volver al inicio</ButtonLink>
    </div>
  )
}
