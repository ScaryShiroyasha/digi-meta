/**
 * El único lugar donde se decide qué implementación de la API usa la app.
 *
 * Hoy: los datos de prueba. En la Fase 4 creas `http.ts` con un cliente
 * fetch que implemente la misma interfaz `Api` y cambias esta línea.
 * Las páginas no se enteran del cambio: sólo conocen `api`.
 */
import { mockApi } from './mock/mockApi'

// TODO(Fase 4): reemplazar mockApi por el cliente HTTP real (docs/frontend-rediseno.md).
import type { Api } from './types'

export const api: Api = mockApi

/** true mientras la app use datos de prueba (muestra el aviso de demo). */
export const USING_MOCK_DATA = true
