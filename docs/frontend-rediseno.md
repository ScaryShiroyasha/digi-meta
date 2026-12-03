# Rediseño del frontend: guía para ponerse al día

> Rama `feat/frontend-rediseno`, diciembre 2026. Frontend nuevo en `frontend/`,
> funcionando con **datos de prueba** porque la API todavía no existe (Fase 1 en curso).

## Resumen en 30 segundos

- Están todas las pantallas del MVP: Inicio, Torneos (filtros + paginación),
  Detalle de torneo, Meta (dashboard), ficha de Arquetipo, Ingresar y Reportar.
- Los datos salen de un **generador determinista** (~80 torneos en 8 meses) y de
  funciones que calculan las métricas igual que lo hará Django en la Fase 5.
- Las páginas no saben que los datos son falsos: le piden todo a un objeto `api`.
  En la Fase 4 cambias **una línea** (`src/api/client.ts`) para usar la API real.
- Queda para ti lo central de la Fase 4: cliente HTTP, tipos generados desde
  OpenAPI, autenticación y errores del servidor (detalle al final).
- 128 tests pasan (`npm test`), `tsc` y el lint sin errores, y el build de producción funciona.

## Cómo correrlo

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest, una pasada
npm run test:watch # Vitest en modo watch
npm run typecheck  # tsc
npm run lint       # oxlint
npm run build      # build de producción en dist/
```

> **Versiones nuevas:** la plantilla actual de Vite trae **Vite 8**, **TypeScript 7**
> (el compilador nuevo, escrito en Go: por eso `tsc` es tan rápido) y **oxlint**
> en vez de ESLint. Además: React 19, React Router 8, Tailwind 4, TanStack Query 5,
> Recharts 3, react-hook-form 7.

## Dirección visual

**Principio central:** el único color "con color" de la página es el de las cartas.
Botones, links y bordes son neutros. Así, cuando algo es rojo o azul, significa
"rojo o azul del juego", nunca "botón" o "alerta".

| Token | Valor | Uso |
|---|---|---|
| `noche` | `#10172a` | Fondo de la página |
| `panel` / `panel-2` | `#172036` / `#1f2a44` | Superficies y hover |
| `linea` / `linea-2` | `#2c3856` / `#3a4768` | Bordes finos |
| `tinta` / `tinta-2` / `tinta-3` | `#e9edf5` / `#a3aec6` / `#7c88a4` | Texto (todos ≥ 4.5:1 sobre `panel`) |
| `game-*` | 7 colores | Sólo para colores de cartas |

- **Tipografía:** IBM Plex Sans (texto y tablas) + IBM Plex Sans Condensed (títulos).
  **Doto**, una fuente de matriz de puntos como la pantalla LCD de un V-Pet, se usa
  sólo en el logo y en los números de posición del top: es el detalle memorable.
- **La franja de color** (`ColorSpine`) acompaña a cada mazo en toda la app, como la
  banda de color del marco de una carta. Negro y Blanco llevan un anillo para verse
  sobre fondo oscuro; un rogue se dibuja con rayas neutras.
- **Filas antes que tarjetas:** los datos van en tablas y listas con líneas finas.
  Sólo es "tarjeta" lo que es un objeto en sí (el último torneo, cada mini gráfico).
- Todos los tokens están en `src/styles/index.css`. Volver a los colores de la v1
  es cambiar ese archivo.

## Estructura

```
frontend/src/
├── main.tsx                 Punto de entrada: QueryClient + Router
├── app/
│   ├── router.tsx           Rutas (en español: /torneos, /meta, /reportar...)
│   └── queryClient.ts       Config global de TanStack Query (caché, reintentos)
├── api/
│   ├── types.ts             Contrato de la API (provisorio, ver "Lo que queda")
│   ├── client.ts            ⭐ Dónde se elige mock o API real
│   ├── queries.ts           Todas las consultas (queryKey + queryFn)
│   ├── constants.ts         PAGE_SIZE (debe calzar con DRF)
│   └── mock/
│       ├── seed.ts          Tiendas y arquetipos de demo
│       ├── generate.ts      Generador determinista de torneos
│       ├── stats.ts         ⭐ Cálculo de métricas = especificación de la Fase 5
│       └── mockApi.ts       Implementación de prueba de la interfaz Api
├── lib/                     Fechas, etiquetas, filtros de la URL, utilidades de gráficos
├── components/
│   ├── deck/                ColorSpine, DeckName, RankNumeral
│   ├── charts/              TrendChart (Recharts), barras en HTML
│   ├── filters/             Filtros conectados a la URL
│   ├── tournaments/         Tabla de torneos y lista del top
│   ├── layout/              Barra superior, logo, pie
│   └── ui/                  Botón, campos de formulario, estados (carga, vacío, error)
└── pages/                   Una carpeta/archivo por pantalla
```

## Cómo viaja un dato (ejemplo: el dashboard)

```
URL /meta?periodo=180d&formato=evo_cup
  │  readStatsFilters()            lib/filters.ts
  ▼
{ format: 'evo_cup', date_from: '2026-06-06' }
  │  useQuery(queries.metaStats(filtros))
  ▼
queryKey ['stats', 'meta', filtros]  ──► ¿está en caché y fresco? → lo devuelve
  │  si no: queryFn → api.getMetaStats(filtros)
  ▼
mockApi  →  stats.ts calcula  →  JSON con la forma de /api/stats/meta/
  ▼
MetaPage dibuja tabla y gráficos
```

Puntos para mirar con calma:

- **Los filtros viven en la URL**, no en `useState`: se pueden compartir por link,
  sobreviven a recargar y el botón "atrás" funciona.
- **`keepPreviousData`**: al cambiar un filtro, la tabla anterior queda atenuada
  mientras llegan los datos nuevos, en vez de parpadear con un esqueleto.
- **Consulta dependiente** en Inicio: el detalle del último torneo espera a saber
  su id (`enabled`).
- **Lazy loading:** Meta y Arquetipo cargan Recharts sólo cuando entras a esas páginas
  (`pages/lazyPages.ts`). Mira en `npm run build` cómo queda en otro archivo JS.

## Los datos de prueba como especificación del backend

`src/api/mock/stats.ts` hace en TypeScript lo que tus endpoints `/api/stats/...` harán
con el ORM, y `stats.test.ts` tiene los casos con resultados conocidos. En la Fase 5
puedes portar esos mismos casos a pytest.

Campos que el frontend espera y conviene que tus serializers entreguen:

| Endpoint | Campo | Por qué |
|---|---|---|
| `GET /api/tournaments/` | `top_size`, `winner` | La tabla muestra el tamaño del top y el ganador sin pedir el detalle |
| `GET /api/stats/meta/` | `rogue` aparte de `rows` | Los rogue no tienen arquetipo, pero ocupan puestos |
| `GET /api/stats/colors/` | `rogue_slots` | Para explicar por qué no suman al gráfico |
| `GET /api/archetypes/{slug}/stats/` | `finishes`, `best_finish`, `recent` | La ficha del arquetipo |

Si prefieres otra forma, cambia `types.ts` y TypeScript te marcará cada lugar que ajustar.

Dos decisiones de datos que tomé y conviene que revises:

1. **El mes en curso no se grafica** en las tendencias: con 1 o 2 torneos da picos
   de 0 % o 25 % que no significan nada (`lib/chart.ts`).
2. **Las líneas son rectas entre meses**, no curvas: con pocos puntos, una curva
   inventa valores intermedios.

## Lo que queda para ti (Fase 4)

Buscar `TODO(Fase 4)` en el código te lleva a cada punto.

1. **Proxy de Vite** `/api` → `http://localhost:8000` en `vite.config.ts`, para
   trabajar con el mismo origen también en local.
2. **Cliente HTTP** `src/api/http.ts` que implemente la interfaz `Api` de `types.ts`:
   - `fetch` con `credentials: 'same-origin'` para que viaje la cookie de sesión;
   - header `X-CSRFToken` (leído de la cookie `csrftoken`) en POST/PUT/DELETE;
   - si `!response.ok`, lanzar `new ApiError(status, ...)`: la interfaz ya sabe
     mostrar un 404 distinto de un error de red;
   - armar el query string desde los filtros (`URLSearchParams`).
   - Luego, en `client.ts`: `export const api: Api = httpApi` y `USING_MOCK_DATA = false`.
3. **Tipos generados:** `npx openapi-typescript http://localhost:8000/api/schema/ -o src/api/schema.d.ts`
   y que `types.ts` re-exporte desde ahí. Agrega el comando como script de npm.
4. **Autenticación** (ADR 0002): `useQuery` para `GET /api/auth/me/`, mutations de
   login y logout, el botón "Ingresar" pasa a mostrar al usuario, y un guardia de
   ruta para `/reportar` (`app/router.tsx`). Manejar 401 (no hay sesión) y 403
   (hay sesión pero no es reportero).
5. **Errores del servidor en el reporte:** DRF responde 400 con un objeto por campo
   (y una lista por cada puesto en `placements`). Recórrelo y usa `setError()` de
   react-hook-form para mostrarlo bajo cada campo (`pages/report/ReportPage.tsx`).

## Preguntas para comprobar que se entendió

1. Si dos componentes llaman `useQuery(queries.stores())` al mismo tiempo, ¿cuántas
   peticiones se hacen y por qué?
2. ¿Qué pasaría si la `queryKey` de `metaStats` no incluyera los filtros?
3. `reportRules.ts` valida que el top no sea más grande que los participantes.
   ¿Por qué igual hay que validarlo en el serializer de Django?
4. ¿Por qué `toPayload()` manda `archetype: null` cuando el puesto es rogue, aunque
   el usuario haya elegido un arquetipo antes de marcar la casilla?
5. En `/meta` la columna dice "Presencia en top" y no "Meta share". ¿Qué dato
   necesitarías registrar para poder calcular un meta share real?

## Lo que no pude hacer

- No pude leer el repo `Digi-web` (la v1), así que el tema visual es nuevo en vez de
  partir de `theme.css`. Si algo de la v1 vale la pena rescatar, se integra fácil.
- Los nombres y colores de los arquetipos de demo son ilustrativos; las tiendas son
  inventadas.
- Los campos de fecha se muestran en el formato del idioma del navegador (son
  `<input type="date">` nativos).
