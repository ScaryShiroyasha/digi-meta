import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/types'

/**
 * Configuración global de TanStack Query.
 *  - staleTime: durante 1 minuto un dato se considera "fresco" y no se vuelve
 *    a pedir al volver a una página. Las estadísticas no cambian segundo a segundo.
 *  - retry: reintenta errores de red, pero no un 404 (no va a aparecer solo).
 */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) =>
          !(error instanceof ApiError && error.status < 500) && failureCount < 2,
      },
    },
  })
}
