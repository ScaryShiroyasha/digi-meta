# Rediseño del frontend: guía para ponerse al día

> Rama `feat/frontend-rediseno`, diciembre 2026. Frontend nuevo en `frontend/`,
> funcionando con **datos de prueba** porque la API todavía no existe (Fase 1 en curso).

## Resumen en 30 segundos

- Están todas las pantallas del MVP: Inicio, Torneos (filtros + paginación),
  Detalle de torneo, Meta (dashboard), **Comparar ediciones**, ficha de Arquetipo,
  Ingresar y Reportar.
- Todo se mira **por edición** (el formato de juego: BT-24, BT-25, BT-26), con las
  fechas reales de lanzamiento. Por defecto se muestra la edición vigente.
- Cada mazo se muestra con su **carta clave**. Mientras no haya imágenes, aparece un
  marcador con los colores y las iniciales del mazo.
- **Torta de participación** interactiva (por edición, por mes y por torneo): al pasar el
  mouse por un trozo se ve la ficha de ese mazo. Cuando haya imágenes, cada trozo se
  rellena con su carta clave.
- Los datos salen de un **generador determinista** (~110 torneos desde BT-24) con una
  historia armada a propósito: Chronomon aparece en BT-26, Blue Flare se cae del meta.
  Las métricas se calculan igual que lo hará Django en la Fase 5.
- Las páginas no saben que los datos son falsos: le piden todo a un objeto `api`.
  En la Fase 4 cambias **una línea** (`src/api/client.ts`) para usar la API real.
- Queda para ti: el backend de ediciones e imágenes (ADR 0003) y lo central de la
  Fase 4: cliente HTTP, tipos generados desde OpenAPI, autenticación y errores del
  servidor (detalle al final).
- **Segunda pasada de diseño:** contraste medido con APCA, textos más claros, letra
  mínima de 13 px, cada sección en su caja y un solo acento naranja para lo interactivo.
  Las referencias de UX están en *Dirección visual*.
- 187 tests pasan (`npm test`), `tsc` y el lint sin errores, y el build de producción funciona.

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

## Pantallas y rutas

| Ruta | Qué muestra |
|---|---|
| `/` | Los 5 mazos que más llegan al top en la edición vigente, qué subió y qué bajó respecto de la edición anterior, y los últimos torneos como tarjetas con su top 4 (la idea de la v1) |
| `/meta?edicion=bt-26&mes=&tipo=&tienda=` | Dashboard de una edición (o de un mes): torta de participación con ficha al pasar el mouse, tabla de presencia, victorias y conversión, evolución por edición y presencia por color |
| `/meta/comparar?desde=bt-25&hasta=bt-26` | Qué mazos entraron al meta, salieron, subieron o bajaron entre dos ediciones, más un gráfico con todos los mazos |
| `/arquetipos/:slug` | Ficha de un mazo: carta clave, números de la edición, evolución por edición, resultados por posición y recientes |
| `/torneos` | Listado con filtros (edición, tipo, tienda, arquetipo) |
| `/torneos/:id` | Detalle con el top completo y, en tops de 8 o 16, la torta del reparto del top |
| `/reportar` | Formulario de reporte; la edición se propone según la fecha |
| `/ingresar` | Login (sólo la interfaz) |

## Dirección visual

**Dos tipos de color, sin mezclarlos:**

- Los **7 colores del juego** (`game-*`) viven sólo en las marcas de mazo: la carta
  clave, la franja de color y los trozos de la torta. Si algo es rojo o azul, significa
  "rojo o azul del juego".
- Un **único acento naranja** (`acento`) marca lo interactivo y lo destacado: botón
  principal, pestaña activa, foco del teclado, barras de datos, el 1° lugar y la
  etiqueta "nuevo". El naranja no es color del juego, así que no se confunde con un mazo.

Todos los tokens están en `src/styles/index.css`.

| Token | Valor | Uso | APCA sobre `panel` |
|---|---|---|---|
| `noche` | `#080c18` | Fondo de la página | |
| `panel` / `panel-2` | `#131b2f` / `#1c2640` | Cajas / superficies dentro de una caja (encabezado de tabla, fichas) | |
| `linea` / `linea-2` | `#2a3652` / `#3d4c6d` | Divisores / bordes de controles | |
| `tinta` | `#f1f4f9` | Títulos, valores y todo lo que hay que leer | Lc 99 |
| `tinta-2` | `#cbd4e4` | Descripciones y texto secundario | Lc 77 |
| `tinta-3` | `#aeb8ce` | Datos cortos de apoyo (fechas, unidades, ejes), nunca párrafos | Lc 62 |
| `acento` / `acento-2` | `#ff9a4d` / `#ffb47a` | Interacción y destacados / su hover. Encima va texto `noche` en semibold (Lc 61) | |
| `game-*` | 7 colores | Sólo colores de cartas | |

### Por qué se cambió el contraste

Los textos suaves de la primera versión **pasaban WCAG 2** y aun así costaba leerlos:
`tinta-2` daba 7,3:1 y `tinta-3` 4,6:1. El problema es la fórmula: WCAG 2 mide mal los
pares de colores oscuros, que es justo el caso del modo oscuro. **APCA**, el método que
se evalúa para WCAG 3, pone esos mismos colores en **Lc 56** y **Lc 36**, bajo el mínimo
de **Lc 75** que pide para texto corrido (lo preferido es Lc 90). Por eso los tokens
nuevos se calibraron con APCA y no con la razón de WCAG 2.

Qué cambió:

1. **Texto más claro:** `tinta-2` pasó de Lc 56 a Lc 77 y `tinta-3` de Lc 36 a Lc 62.
2. **Letra mínima más grande:** `text-xs` = 13 px y `text-sm` = 15 px. El texto chico y
   delgado se percibe con menos contraste del que dice el número.
3. **Superficies separadas:** el fondo se oscureció y las cajas se aclararon. Como en el
   modo oscuro de Material, lo que está "más arriba" es más claro, y nada es negro puro.
4. **Cajas por sección** (`Card`, en `components/ui/Card.tsx`): cada sección vive en una
   caja con borde, sombra corta y título. Dentro de una caja no van más cajas con borde:
   se usa `panel-2`. Las barras de filtros usan `toolbarClass` (o `toolbarBoxClass` si
   la barra es una grilla).
5. **Un solo acento** para lo interactivo, en vez de botones blancos y grises.

Para medir un par de colores (paquetes `apca-w3` y `colorparsley`, no están en el
proyecto):

```js
import { APCAcontrast, sRGBtoY } from 'apca-w3'
import { colorParsley } from 'colorparsley'

const lc = (texto, fondo) =>
  APCAcontrast(sRGBtoY(colorParsley(texto)), sRGBtoY(colorParsley(fondo)))

lc('#cbd4e4', '#131b2f') // ≈ -77: negativo = texto claro sobre fondo oscuro
```

### Tipografía y marcas de mazo

- **Tipografía:** IBM Plex Sans (texto y tablas) + IBM Plex Sans Condensed (títulos).
  **Doto**, una fuente de matriz de puntos como la pantalla LCD de un V-Pet, se usa
  sólo en el logo, en los números de posición y en las iniciales del marcador de carta.
- **La carta clave** (`DeckArt`) identifica al mazo donde es protagonista (rankings,
  tops, comparaciones). Abajo lleva una franja con los colores del mazo, así el color
  no depende de la imagen. En tablas densas basta la **franja de color** (`ColorSpine`).
- **Cajas por sección, filas adentro:** los datos siguen en tablas y listas con líneas
  finas; la caja agrupa la sección completa. Sólo es tarjeta suelta lo que es un objeto
  en sí (un torneo, cada mini gráfico).

**De la v1** tomé la portada como "meta report", los torneos como tarjetas con su
top 4 y el 1° lugar destacado (ahora con el acento). La paleta de la v1 (azul, violeta,
esmeralda, naranja...) chocaba con los 7 colores del juego: por eso aquí hay un solo
acento, el naranja, que no es color del juego.

### Referencias de UX

- Material Design, [Dark theme](https://m2.material.io/design/color/dark-theme): gris
  oscuro en vez de negro, superficies más claras según la elevación y acentos
  desaturados.
- Material, [codelab de tema oscuro](https://codelabs.developers.google.com/codelabs/design-material-darktheme/index.html):
  niveles de énfasis del texto (87 %, 60 % y 38 % de opacidad).
- [APCA introduction](https://github.com/Myndex/apca-introduction) y
  [Why APCA](https://github.com/Myndex/SAPC-APCA/blob/master/documentation/WhyAPCA.md):
  umbrales Lc y por qué WCAG 2 falla en modo oscuro.
- Nielsen Norman Group, [Cards: UI-Component Definition](https://www.nngroup.com/articles/cards-component/):
  las tarjetas sirven para agrupar información.
- Jakob Nielsen, [Cards: How a 3×5 Rectangle Conquered Screen Design](https://www.uxtigers.com/post/card-pattern):
  el borde hace el trabajo de agrupar, pero poner tarjetas en todas partes es un error.
- Toptal, [The Principles of Dark UI Design](https://www.toptal.com/designers/ui/dark-mode-ui-design-tips),
  y UX Planet, [8 Tips for Dark Theme Design](https://uxplanet.org/8-tips-for-dark-theme-design-8dfc2f8f7ab6):
  pocos acentos, claros y desaturados.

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
│       ├── seed.ts          Tiendas, ediciones reales y arquetipos de demo
│       ├── generate.ts      Generador determinista de torneos
│       ├── stats.ts         ⭐ Cálculo de métricas = especificación de la Fase 5
│       └── mockApi.ts       Implementación de prueba de la interfaz Api
├── lib/
│   ├── editions.ts          Edición vigente, anterior, próxima, la de la URL
│   ├── compare.ts           ⭐ Comparación entre ediciones (umbrales y grupos)
│   ├── share.ts             ⭐ Trozos de la torta (con "Otros" y rogue)
│   ├── donut.ts             Geometría de la torta (ángulos y paths SVG)
│   ├── filters.ts, months.ts  Filtros de la URL (edición, mes...) ↔ filtros de la API
│   └── chart.ts, dates.ts, labels.ts, deck.ts
├── components/
│   ├── deck/                DeckArt, ColorSpine, DeckName, RankNumeral, EditionTag
│   ├── charts/              ShareDonut + ShareLegend (torta), TrendChart (Recharts), barras
│   ├── filters/             Filtros conectados a la URL + useEditionScope
│   ├── tournaments/         Tarjeta, tabla, top y reparto (torta) de un torneo
│   ├── layout/              Barra superior, logo, pie
│   └── ui/                  Botón, Card (cajas), campos de formulario, estados (carga, vacío, error)
└── pages/                   Un archivo por pantalla (Meta, Arquetipo y Comparar con lazy);
                             pages/meta/MetaShare.tsx es la sección de la torta del Meta
```

## Cómo viaja un dato (ejemplo: el dashboard)

```
URL /meta?edicion=bt-26&tipo=evo_cup
  │  useEditionScope(): pide /api/editions/ y resuelve "bt-26"
  │  (sin ?edicion= → la edición vigente hoy)
  ▼
readStatsFilters()  →  { edition: 'bt-26', format: 'evo_cup' }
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
- **Consulta que depende de otra:** las estadísticas esperan a que lleguen las
  ediciones, porque sin ellas no se sabe cuál es la vigente (`useEditionScope`).
- **Dos consultas, un cálculo:** la comparación pide `/stats/meta/` dos veces (una por
  edición) y las cruza en `lib/compare.ts`. La de la edición vigente ya está en caché
  si vienes del Inicio o del Meta.
- **`keepPreviousData`**: al cambiar un filtro, la tabla anterior queda atenuada
  mientras llegan los datos nuevos, en vez de parpadear con un esqueleto.
- **Lazy loading:** Meta, Arquetipo y Comparar cargan su código (y Recharts) sólo
  cuando entras (`pages/lazyPages.ts`). En `npm run build` se ven en archivos JS aparte.

## Ediciones, comparación e imágenes

Las decisiones están en la [ADR 0003](decisiones/0003-ediciones-e-imagenes.md)
(propuesta, para que la revises y la aceptes o la cambies). En corto:

- **`Edition`** es un catálogo nuevo (`code`, `name`, `slug`, `release_date`) y cada
  torneo guarda su edición. El formulario la propone según la fecha y valida que la
  edición haya salido a más tardar ese día.
- **La evolución es por edición**, no por mes. La edición en curso se dibuja con un
  punto hueco, porque sus números todavía cambian.
- **Comparar:** "en el meta" = presencia ≥ 3 %; "entró/salió" = cruzó ese umbral;
  "subió/bajó" = cambió 2 puntos porcentuales o más; "nuevo" = 0 puestos en la
  edición anterior. Con menos de 10 torneos en una edición aparece una advertencia.
- **Imágenes:** la API entrega `image_url` (o `null`). El componente `DeckArt` recorta
  el arte de la carta (mitad superior) y, si no hay imagen o no carga, muestra el
  marcador. La demo no trae imágenes: no podía usar el arte oficial de las cartas.

## La torta de participación

La pediste como gráfico de torta aunque no sea lo más recomendado en general, porque en
el TCG es la forma habitual de mostrar qué mazos dominan un formato, un mes o un torneo.
Para que se lea bien:

- **Qué mide:** la parte de los **puestos de top** que ocupó cada mazo (suma 100 %).
  No es el "meta share" de todos los inscritos, por la misma limitación de siempre.
- **Pocos trozos:** los 10 mazos más presentes (con al menos 2 %) tienen trozo propio;
  el resto va en "Otros" y los rogue en su propio trozo (`lib/share.ts`).
- **Va con números exactos:** la leyenda y la tabla de abajo dan los valores precisos;
  la torta es para ver de un vistazo quién domina.
- **Interacción:** pasar el mouse por un trozo (o por una fila de la leyenda) lo saca hacia
  afuera, atenúa el resto y muestra su ficha: participación, puestos, victorias,
  conversión, mejor resultado y cambio respecto del período anterior (la edición anterior,
  o el mes anterior si filtras por mes). Clic o toque lo deja fijo; otro clic lo suelta.
  Con teclado se recorre la leyenda con Tab.
- **Imagen de la carta clave como relleno:** cada trozo usa un `<pattern>` SVG con la
  `image_url` del arquetipo, recortada como `object-fit: cover`. Lo probé con una imagen de
  prueba y funciona; mientras no haya imágenes se usan los colores del mazo. Para que se
  vea el personaje y no el texto de la carta, conviene que el backend entregue el **arte
  recortado y cuadrado**, no la carta completa.
- **Hecha a mano en SVG** (no con Recharts): así se pueden usar patrones con imágenes,
  espacios iguales entre trozos y la misma selección compartida entre torta, leyenda y ficha
  (`components/charts/useSliceSelection.ts`). La geometría está en `lib/donut.ts`, con tests.

## Los datos de prueba como especificación del backend

`src/api/mock/stats.ts` hace en TypeScript lo que tus endpoints `/api/stats/...` harán
con el ORM, y `stats.test.ts` tiene los casos con resultados conocidos. En la Fase 5
puedes portar esos mismos casos a pytest.

Campos que el frontend espera y conviene que tus serializers entreguen:

| Endpoint | Campo | Por qué |
|---|---|---|
| `GET /api/editions/` | `code`, `name`, `slug`, `release_date` | Selectores de edición y "edición vigente" |
| `GET /api/archetypes/` | `key_card`, `image_url` | La carta clave en toda la app |
| `GET /api/tournaments/` | `edition`, `top_size`, `top4` | Las tarjetas muestran el top 4 sin pedir el detalle |
| `GET /api/stats/meta/` | `rogue` aparte de `rows`; `best_finish` en cada fila | Los rogue ocupan puestos sin tener arquetipo; el mejor resultado va en la ficha de la torta |
| `GET /api/stats/trend/` | `editions`, `series[].points[]` por edición | Evolución por edición (ignora `?edition=` y las fechas) |
| `GET /api/stats/colors/` | `rogue_slots` | Para explicar por qué no suman al gráfico |
| `GET /api/archetypes/{slug}/stats/` | `finishes`, `best_finish`, `by_edition`, `recent` | La ficha del arquetipo |

Si prefieres otra forma, cambia `types.ts` y TypeScript te marcará cada lugar que ajustar.

## Lo que queda para ti

### Backend (Fases 1 y 2), por la ADR 0003

1. **Modelo `Edition`** en `catalog`, con su admin, y una data migration que cargue
   BT-24, BT-25, BT-26 y BT-27 (fechas en la ADR).
2. **`Tournament.edition`** (FK, `PROTECT`) y la validación "la edición salió a más
   tardar el día del torneo" en `clean()` y en el serializer.
3. **`Archetype.key_card`** e **`Archetype.image`** (`ImageField`; necesitas Pillow y
   `MEDIA_ROOT`/`MEDIA_URL` en local). El serializer entrega `image_url` absoluta.
4. **Top 4 en el listado sin N+1:**
   `Prefetch('placements', queryset=Placement.objects.filter(position__lte=4).select_related('archetype'), to_attr='top4_list')`.
5. **Filtro `edition`** por slug en django-filter, para torneos y estadísticas.

### Frontend (Fase 4)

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
3. `reportRules.ts` valida que la edición haya salido antes del torneo. ¿Por qué igual
   hay que validarlo en Django?
4. ¿Por qué guardamos la edición del torneo en vez de calcularla siempre desde la fecha?
5. Un mazo pasa de 2,9 % a 3,0 % de presencia y aparece como "entró al meta". ¿Es un
   cambio real? ¿Qué información de la página te ayuda a no sobreinterpretarlo?
6. En `/meta` la columna dice "Presencia en top" y no "Meta share". ¿Qué dato
   necesitarías registrar para poder calcular un meta share real?
7. La torta junta los mazos chicos en "Otros". ¿Qué se perdería y qué se ganaría si
   mostrara los 21 mazos como trozos separados?
8. El `tinta-3` antiguo daba 4,6:1 (pasa WCAG 2 AA) y aun así costaba leerlo. ¿Qué
   considera APCA que la razón de WCAG 2 no considera, y por qué pesa más en modo oscuro?

## Pendientes y límites

- Los nombres y colores de los arquetipos de demo son ilustrativos; las tiendas son
  inventadas. Las ediciones y sus fechas sí son reales.
- No hay imágenes de cartas en la demo (sólo marcadores).
- El selector de arquetipo del formulario es un `<select>` nativo: no puede mostrar
  imágenes. Cuando haya más de ~30 arquetipos convendrá un autocompletado con
  búsqueda y miniaturas (como el `AutocompleteInput` de la v1, con roles ARIA de combobox).
