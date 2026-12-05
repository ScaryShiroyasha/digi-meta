/**
 * Estructura común a todas las páginas: barra superior, aviso de datos de
 * prueba, contenido (<Outlet />) y pie.
 */
import { Suspense } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router'
import { Toaster } from 'sonner'
import { USING_MOCK_DATA } from '@/api/client'
import { buttonClass } from '@/components/ui/buttonClass'
import { Skeleton } from '@/components/ui/States'
import { Wordmark } from './Wordmark'

const NAV = [
  { to: '/meta', label: 'Meta' },
  { to: '/torneos', label: 'Torneos' },
  { to: '/reportar', label: 'Reportar' },
]

function navClass({ isActive }: { isActive: boolean }) {
  return `relative px-1 py-3 text-sm font-medium transition-colors ${
    isActive
      ? 'text-tinta after:absolute after:inset-x-1 after:-bottom-px after:h-[3px] after:rounded-t-sm after:bg-acento'
      : 'text-tinta-2 hover:text-tinta'
  }`
}

export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-tinta focus:px-3 focus:py-2 focus:text-noche"
      >
        Saltar al contenido
      </a>

      {USING_MOCK_DATA && (
        <div className="border-b border-acento/30 bg-acento/10">
          <p className="mx-auto max-w-6xl px-4 py-1.5 text-xs text-tinta sm:px-6">
            <span className="font-semibold text-acento">Modo demo:</span> los torneos y
            estadísticas son datos de prueba generados en el navegador.
          </p>
        </div>
      )}

      <header className="border-b border-linea bg-panel shadow-caja">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-1 px-4 pt-3 sm:flex-nowrap sm:px-6 sm:py-0">
          <Link to="/" aria-label="Digi Meta, inicio" className="rounded-sm py-1">
            <Wordmark />
          </Link>
          <Link
            to="/ingresar"
            className={buttonClass('secondary', 'sm', 'ml-auto sm:order-last')}
          >
            Ingresar
          </Link>
          {/* En móvil la navegación baja a su propia fila, a ancho completo. */}
          <nav aria-label="Principal" className="order-last w-full sm:order-none sm:w-auto">
            <ul className="-mb-px flex gap-5">
              {NAV.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} className={navClass}>
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main id="contenido" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {/* Mientras se descarga el código de una página "lazy". */}
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </main>

      <footer className="border-t border-linea bg-panel">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-tinta-3 sm:flex-row sm:justify-between sm:px-6">
          <p>Resultados reportados por la comunidad. Sólo se publican torneos aprobados.</p>
          <p>
            Digi Meta es un proyecto de fans, sin relación con Bandai.
          </p>
        </div>
      </footer>

      <ScrollRestoration />
      <Toaster
        theme="dark"
        position="bottom-right"
        toastOptions={{
          classNames: {
            toast: '!bg-panel-2 !border-linea-2 !text-tinta !font-sans',
            description: '!text-tinta-2',
          },
        }}
      />
    </div>
  )
}

function PageFallback() {
  return (
    <div className="flex flex-col gap-4" aria-busy>
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-5 w-96 max-w-full" />
      <Skeleton className="mt-6 h-72 w-full" />
    </div>
  )
}
