/**
 * Rutas de la app. Las URLs van en español porque las ve el usuario.
 * Meta y Arquetipo se cargan con lazy (ver pages/lazyPages.ts).
 */
import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { HomePage } from '@/pages/HomePage'
import { ArchetypePage, ComparePage, MetaPage } from '@/pages/lazyPages'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage, RouteErrorPage } from '@/pages/NotFoundPage'
import { ReportPage } from '@/pages/report/ReportPage'
import { TournamentDetailPage } from '@/pages/TournamentDetailPage'
import { TournamentsPage } from '@/pages/TournamentsPage'

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'meta', element: <MetaPage /> },
      { path: 'meta/comparar', element: <ComparePage /> },
      { path: 'torneos', element: <TournamentsPage /> },
      { path: 'torneos/:id', element: <TournamentDetailPage /> },
      { path: 'arquetipos/:slug', element: <ArchetypePage /> },
      // TODO(Fase 4): proteger /reportar para que sólo entren reporteros con sesión.
      { path: 'reportar', element: <ReportPage /> },
      { path: 'ingresar', element: <LoginPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
