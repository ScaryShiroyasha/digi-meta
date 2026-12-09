/**
 * Páginas que se cargan "perezosamente" (lazy): su código, que incluye la
 * librería de gráficos, se descarga recién cuando alguien entra ahí.
 */
import { lazy } from 'react'

export const MetaPage = lazy(() => import('./MetaPage'))
export const ArchetypePage = lazy(() => import('./ArchetypePage'))
export const ComparePage = lazy(() => import('./ComparePage'))
