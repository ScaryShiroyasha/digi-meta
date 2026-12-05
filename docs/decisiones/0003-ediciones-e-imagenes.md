# 3. Ediciones como formato de juego e imagen de carta clave

- **Estado:** Propuesta (el frontend ya la usa con datos de prueba; falta el backend)
- **Fecha:** 2026-12-03

## Contexto
En Digimon Card Game el formato de juego lo define la última edición
lanzada: un torneo de BT-25 y uno de BT-26 se juegan con cartas distintas,
así que mezclarlos en una misma estadística confunde. Lo que la comunidad
quiere saber es qué mazos dominan en el formato actual, cuáles surgieron
con la edición nueva y cuáles se cayeron del meta.

Además, los jugadores reconocen un mazo por su carta clave, no sólo por
su nombre: una imagen hace que rankings y tops se lean de un vistazo.

## Decisión

### 1. Tabla `Edition` y edición en cada torneo
- Nueva tabla `Edition` en la app `catalog`: `code` ("BT-26", único),
  `name` ("Timeless Bonds"), `slug` ("bt-26", único) y `release_date`
  (lanzamiento en inglés; desde ese día rige el formato).
- `Tournament.edition` → FK a `Edition` (`on_delete=PROTECT`), **guardada
  explícitamente**. El formulario la propone según la fecha (la última
  edición con `release_date` ≤ fecha del torneo), pero quien reporta
  puede cambiarla.
- Validación en el servidor: la edición tiene que haber salido a más
  tardar el día del torneo.
- Ediciones reales para cargar: BT-24 Time Stranger (2026-01-23),
  BT-25 Dual Revolution (2026-05-22), BT-26 Timeless Bonds (2026-09-04) y
  BT-27 Ignition of X (2026-12-11, anunciada). Fechas del sitio oficial
  de Bandai y de tiendas; confírmalas al cargarlas.

### 2. Las estadísticas se miran por edición
- `/api/tournaments/` y `/api/stats/...` aceptan `?edition=<slug>`.
- El dashboard, el inicio y la ficha de arquetipo muestran por defecto la
  **edición vigente**; "Todas las ediciones" queda como opción.
- La tendencia deja de ser mensual y pasa a ser **por edición**:
  `/api/stats/trend/` devuelve la presencia de cada arquetipo en cada
  edición (ignora `edition`, porque su objetivo es comparar ediciones).

### 3. Comparación entre ediciones (`/meta/comparar`)
Se calcula en el frontend a partir de dos respuestas de
`/api/stats/meta/?edition=...`, con estas definiciones:

| Término | Definición |
|---|---|
| En el meta | Presencia en top ≥ 3 % de los puestos de top de la edición |
| Entró al meta | < 3 % en la edición anterior y ≥ 3 % en la nueva |
| Salió del meta | ≥ 3 % en la anterior y < 3 % en la nueva |
| Subió / bajó | Sigue en el meta y su presencia cambió 2 puntos porcentuales o más |
| Nuevo | No tuvo ni un puesto de top en la edición anterior |
| Pocos datos | Edición con menos de 10 torneos: se muestra una advertencia |

Los umbrales son decisiones de producto, no verdades: viven en
`frontend/src/lib/compare.ts` y se ajustan con datos reales.

### 4. Imagen de carta clave en `Archetype`
- `Archetype.key_card` (texto, p. ej. "BT26-082", opcional) e
  `Archetype.image` (`ImageField`, opcional). La API entrega
  `image_url` (URL absoluta o `null`).
- En producción las imágenes van a un bucket S3 con `django-storages`,
  servidas por CloudFront (Fase 6). En local, `MEDIA_ROOT`.
- Si no hay imagen (o no carga), el frontend muestra un marcador con los
  colores y las iniciales del mazo.
- La misma imagen rellena el trozo del mazo en la torta de participación.
  Por eso conviene subir el **arte recortado y cuadrado** de la carta, no
  la carta completa: en un trozo angosto, la carta completa mostraría el
  texto en vez del personaje.

## Alternativas consideradas
- **Calcular la edición sólo desde la fecha, sin guardarla.** Más simple,
  pero las fechas de lanzamiento varían por región y hay eventos con
  reglas propias; guardarla deja corregir casos raros desde el admin.
- **Calcular la comparación en el backend** (`/api/stats/compare/`). Sería
  lo indicado si otro cliente la necesitara; hoy son dos llamadas que ya
  existen y una resta, así que no justifica otro endpoint.
- **Enlazar directo a imágenes de un sitio externo** usando el código de la
  carta. Cero subidas, pero depende de un tercero (disponibilidad,
  cambios de URL y sus condiciones de uso). Se puede usar como relleno
  inicial y migrar a S3 después.

## Consecuencias
- ✅ Las estadísticas comparan formatos comparables, y la pregunta "¿qué
  cambió con la nueva edición?" tiene respuesta directa.
- ✅ `Edition` es otra dimensión del esquema estrella: `Placement` sigue
  siendo la tabla de hechos.
- ✅ Las imágenes en S3 + CloudFront agregan un caso real de archivos
  estáticos subidos por usuarios (media) al proyecto.
- ⚠️ Una migración más en `catalog` y otra en `tournaments` (la FK nueva
  necesita un valor para los torneos que ya existan: una data migration
  que asigne la edición vigente según la fecha).
- ⚠️ Cada edición nueva hay que cargarla en el admin el día que sale.
- ⚠️ "Formato" queda ambiguo: en la comunidad es la edición, en el modelo
  `Tournament.format` es el tipo de evento. La interfaz ya dice "Tipo de
  torneo"; conviene evaluar renombrar el campo a `event_type`
  (`RenameField` en una migración).
