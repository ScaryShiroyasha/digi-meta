# Plan de reconstrucción — Digi Meta (v2 de Digi-web)

> Registro de top cuts de torneos de Digimon TCG + dashboard de meta.
> Stack: React + Django + AWS. Un dev, alcance reducido, foco en CV y en aprender.
> Ritmo estimado: ≈3 meses a 6–8 h por semana (lo ajustamos según cómo vayas).
> Repo: https://github.com/ScaryShiroyasha/digi-meta · v1 archivada con el tag `v1-pocketbase` en `Digi-web`.

---

## 1. Punto de partida (v1)

Lo que había en `Digi-web`:

- **Frontend:** React 19 + Vite + TypeScript + Tailwind v4, react-hook-form, react-router, sonner, lucide. Páginas: Home, Login, Report (formulario de top 4).
- **Backend:** PocketBase (binario + SQLite) con colecciones `Tournaments`, `Stores`, `Decks` y `users`.

**Se reutiliza:** el tema visual (`theme.css` y variables CSS), `Navbar`, `AutocompleteInput`, `TournamentCard`, el layout del formulario de reporte y el uso de react-hook-form.

**Qué cambia y por qué** (cada punto es una lección en sí):

| En v1 | Problema | En v2 |
|---|---|---|
| `top4` guardado como JSON dentro del torneo | Para contar cuántas veces un deck llegó al top hay que abrir cada JSON; la BD no puede agrupar, filtrar ni indexar por arquetipo | Tabla `Placement` (una fila por puesto): las estadísticas pasan a ser un `GROUP BY` |
| `store` como texto libre | "Magic Sur" y "magic sur" cuentan como tiendas distintas | Clave foránea a `Store` |
| El navegador habla directo con la BD (PocketBase) | Las reglas de negocio quedan repartidas en el frontend | API en Django: validación, permisos y cálculos viven en el servidor |
| `pocketbase.exe` y `data.db` commiteados | Binarios y datos en git (mala señal para quien revise el repo) | Repo limpio, BD en Docker/RDS, `.gitignore` correcto |
| `mockData.ts` con datos de Magic, props hardcodeadas en `Home` (con un `throw`), colección `tournaments` vs `Tournaments`, formato por defecto `"Local"` que no está en las opciones | Restos de prototipo | Se limpian al migrar |

---

## 2. Alcance del MVP

**Incluye:**

1. **Público:** listado de torneos con filtros (edición, tipo de torneo, tienda, arquetipo) y detalle de cada torneo con su top y el reparto por mazo.
2. **Público:** dashboard de meta **por edición o por mes** (torta de participación en el top con la carta clave de cada mazo, presencia en top por arquetipo, victorias, distribución por color, evolución por edición), con filtros, y comparación entre dos ediciones: qué mazos entraron al meta, cuáles salieron, cuáles subieron y cuáles bajaron.
3. **Público:** página por arquetipo (carta clave, historial por edición, resultados recientes, listas).
4. **Reporteros con cuenta:** envían reportes de torneo (top 4, 8 o 16).
5. **Moderación:** un admin aprueba los reportes antes de que cuenten (con el admin de Django, sin construir UI).

**Fuera de alcance, a propósito:** registro público de usuarios, base de cartas y parseo de decklists, perfiles y ranking de jugadores, otros juegos, tiempo real, app móvil. Quedan en "Ideas post-MVP" (sección 11).

---

## 3. Arquitectura objetivo

```
Navegador
   │ HTTPS
   ▼
CloudFront ──(por defecto)──────► S3 (build de React, privado vía OAC)
   │
   └──(/api/*, /admin/*)────────► EC2: Docker → Gunicorn + Django (+ WhiteNoise)
                                     │
                                     ▼
                                RDS PostgreSQL (subred privada)

GitHub Actions ──► ECR (imagen) ──► EC2 (deploy vía SSM)
              └──► S3 + invalidación de CloudFront
Secretos: SSM Parameter Store · Logs: CloudWatch · Infra completa en Terraform
```

**Por qué así:**

- **Un solo dominio (CloudFront) para frontend y API.** El navegador ve todo como el mismo origen, así que no hay que configurar CORS y podemos usar las cookies de sesión de Django de forma segura. En desarrollo replicamos lo mismo con el proxy de Vite.
- **EC2 + Docker en vez de ECS Fargate o Elastic Beanstalk.** Es lo más barato y te obliga a entender lo que los servicios gestionados esconden: contenedores, puertos, security groups, procesos. Migrar a Fargate queda como mejora post-MVP (y como buena historia de "cómo evolucionó").
- **Sin ALB ni NAT Gateway.** Son de los cargos fijos que más sorprenden en cuentas personales. CloudFront apunta directo al EC2, y el security group sólo acepta tráfico desde CloudFront.
- **RDS en vez de Postgres dentro del EC2.** Backups, parches y aislamiento de red gestionados, y además es keyword de CV. Si los créditos se acaban, se puede bajar a Postgres en contenedor.
- **Terraform.** Toda la infra en código: reproducible, revisable en PR, y se puede destruir cuando no estés mostrando la demo.

---

## 4. Stack y versiones

- **Backend:** Python 3.13, Django 6.1, Django REST Framework 3.18, django-filter, drf-spectacular (OpenAPI), psycopg 3, Gunicorn, WhiteNoise, django-environ. Tests: pytest + pytest-django + factory_boy. Lint/format: ruff. Dependencias con uv.
- **Frontend:** lo que ya tienes + TanStack Query (estado del servidor), openapi-typescript (tipos generados desde la API), Recharts (gráficos). Tests: Vitest + Testing Library.
- **Infra:** Docker + docker compose (local), Terraform, GitHub Actions, AWS (CloudFront, S3, EC2, ECR, RDS, SSM, CloudWatch, IAM con OIDC).

> Django 6.1 salió en agosto de 2026 y DRF 3.18 ya lo soporta. En abril de 2027 sale Django 6.2 LTS: actualizar será un buen ejercicio real.

---

## 5. Modelo de datos

```
Store        name (único), city, is_active
Color        name  (Red, Blue, Yellow, Green, Black, Purple, White)
Edition      code (único, "BT-26"), name, slug, release_date
Archetype    name (único), slug, colors ↔ Color (M2M), is_active,
             key_card (opcional), image (opcional)
Tournament   store → Store, edition → Edition, date, format, participants,
             reporter → User, status (pending | approved | rejected),
             created_at, updated_at
Placement    tournament → Tournament, position, player_name,
             archetype → Archetype (nulo si es rogue), rogue_name,
             decklist_url, decklist_text
             único (tournament, position)
```

**Tipos de torneo** (campo `format`): Store Tournament, Evo-Cup, Regional, Finals, Casual, Regulation Battle.

**Ediciones:** el formato de juego lo define la última edición lanzada (BT-25, BT-26...). Ver [ADR 0003](decisiones/0003-ediciones-e-imagenes.md).

> El detalle vigente del modelo (diagrama, reglas y colores) está en `docs/modelo-datos.md`.

**Lectura de data engineer:** `Placement` es la tabla de hechos; `Store`, `Edition`, `Archetype`, `Color`, fecha y tipo de torneo son dimensiones. Cada gráfico del dashboard es una agregación sobre `Placement` filtrada por dimensiones: un esquema estrella chiquito.

**Reglas de validación (en el servidor, no sólo en el formulario):**

- Posiciones consecutivas desde 1, sin repetir.
- Top de 4, 8 o 16, y nunca más grande que el número de participantes (top 32 queda fuera por ahora).
- `player_name` opcional.
- Colores: se guardan todos; la categoría se calcula (1 = Mono, 2 = Dual, 3 o más = Multicolor).
- Si es rogue: `rogue_name` obligatorio y `archetype` vacío. Si no: al revés.
- Fecha del torneo no futura.
- La edición tiene que haber salido a más tardar el día del torneo.

---

## 6. Contrato de la API (borrador)

| Método | Ruta | Quién | Para qué |
|---|---|---|---|
| GET | `/api/tournaments/?edition=&format=&store=&archetype=&date_from=&date_to=` | Público | Listado paginado (sólo aprobados), con la edición y el top 4 de cada torneo |
| GET | `/api/tournaments/{id}/` | Público | Detalle con su top |
| POST | `/api/tournaments/` | Reportero | Crea torneo + placements en una sola petición |
| GET | `/api/stores/`, `/api/archetypes/`, `/api/editions/` | Público | Catálogos (autocompletado); los arquetipos incluyen `key_card` e `image_url` |
| GET | `/api/stats/meta/?edition=&...` | Público | Presencia en top y victorias por arquetipo |
| GET | `/api/stats/trend/?...` | Público | Presencia por edición de cada arquetipo |
| GET | `/api/stats/colors/?...` | Público | Distribución por color |
| GET | `/api/archetypes/{slug}/stats/` | Público | Ficha del arquetipo |
| GET | `/api/auth/csrf/` · POST `/api/auth/login/` · POST `/api/auth/logout/` · GET `/api/auth/me/` | — | Sesión |
| GET | `/api/schema/` · `/api/docs/` | Público | OpenAPI + Swagger UI |
| GET | `/api/health/` | Público | Healthcheck para el deploy |

---

## 7. Métricas del dashboard (definirlas antes de programarlas)

- **Presencia en top** de un arquetipo = puestos de top que ocupó ÷ total de puestos de top en el rango filtrado.
- **Victorias** = cantidad de 1° lugares.
- **Conversión a victoria** = victorias ÷ apariciones en top.
- **Participación en el top (torta)** = presencia en top de cada mazo, en trozos que suman 100 %. Los que no están entre los 10 primeros o tienen menos de 2 % van en "Otros"; los rogue, aparte.
- **Evolución** = presencia en top en cada edición.
- **Cambios entre ediciones:** un mazo está "en el meta" con presencia ≥ 3 %; "entró" o "salió" si cruzó ese umbral entre dos ediciones; "subió" o "bajó" si sigue en el meta y cambió 2 puntos porcentuales o más (definiciones en la ADR 0003).
- **Distribución por color** = presencia en top agregada por color (un deck bicolor cuenta para ambos colores; lo dejamos explícito en la UI).

**Limitación honesta del dato:** sólo registramos el top, no a todos los participantes. Por eso **no** podemos calcular win rate real ni "meta share" del torneo completo, sólo del top cut. La UI debe decir "Presencia en top", no "Meta share". Saber explicar esto en una entrevista vale más que el gráfico.

---

## 8. Fases

Cada fase tiene: objetivo, qué construyes, qué conceptos aprendes, cuándo está lista y una pregunta de entrevista que vas a poder responder.

### Fase 0 — Diseño y setup (≈1 semana)

- **Objetivo:** dejar decidido qué construimos y con qué, antes de escribir código.
- **Construyes:**
  - ✅ Repo nuevo `digi-meta` (público); v1 queda en `Digi-web` con el tag `v1-pocketbase`.
  - ✅ Estructura monorepo: `backend/`, `frontend/`, `infra/`, `docs/`, `.github/workflows/`, más `.gitattributes`, `.gitignore`, `.editorconfig` y README.
  - ✅ Herramientas: Git, Python 3.13 (`py`), uv, Node 24, Docker, gh. Terraform y AWS CLI se instalan en la Fase 6.
  - ✅ En `docs/`: ADR 0001 (monorepo), ADR 0002 (sesión vs JWT) y `modelo-datos.md` con el diagrama entidad-relación.
- **Aprendes:** monorepo, ADR (Architecture Decision Records), por qué se diseña el modelo de datos antes que el código.
- **Lista cuando:** el repo tiene su estructura, el README y las primeras ADR.

### Fase 1 — Backend: modelos, admin y Postgres local (≈1–2 semanas)

- **Objetivo:** Django corriendo contra Postgres en Docker, con el modelo de datos y el admin funcionando.
- **Construyes:**
  - `docker-compose.yml` con Postgres; proyecto Django `config` con apps `catalog` (Store, Color, Archetype, Edition) y `tournaments` (Tournament, Placement).
  - Settings por variables de entorno (django-environ, `.env` fuera de git).
  - Modelos, migraciones y restricciones (`UniqueConstraint`, `CheckConstraint`).
  - Admin con inlines (editar el top dentro del torneo), filtros y búsqueda.
  - Comando `seed_demo` que genera datos realistas.
- **Aprendes:** proyecto vs app, cómo el ORM traduce modelos a tablas, qué es una migración y por qué se commitea, FK/M2M y `on_delete`, restricciones a nivel de BD, comandos de `manage.py`.
- **Lista cuando:** `docker compose up` + `migrate` + `seed_demo` funcionan y puedes cargar un torneo completo desde `/admin`.
- **Entrevista:** "¿Qué pasa cuando corres `makemigrations` y `migrate`?" · "¿Por qué validar en la BD y no sólo en el formulario?"

### Fase 2 — API REST con DRF + tests + CI (≈2 semanas)

- **Objetivo:** endpoints de lectura y creación, documentados y testeados.
- **Construyes:**
  - Serializers, ViewSets y routers para stores, archetypes y tournaments.
  - Serializer anidado para crear torneo + placements en una sola petición, dentro de `transaction.atomic()`.
  - Filtros (django-filter), paginación y orden.
  - `select_related` / `prefetch_related` para evitar N+1 (lo medimos contando queries en los tests).
  - OpenAPI con drf-spectacular y Swagger UI en `/api/docs/`.
  - Tests con pytest: validaciones, endpoints, casos de error.
  - GitHub Actions: ruff + pytest en cada PR.
- **Aprendes:** el ciclo request → URL → view → serializer → ORM → respuesta; validación en serializers; transacciones; el problema N+1; qué es un contrato OpenAPI; pirámide de tests; CI.
- **Lista cuando:** puedes crear un torneo con su top desde Swagger y los tests pasan en GitHub.
- **Entrevista:** "¿Qué es el problema N+1 y cómo lo resolviste?"

### Fase 3 — Autenticación, permisos y moderación (≈1 semana)

- **Objetivo:** sólo reporteros publican y nada aparece sin aprobación.
- **Construyes:**
  - Endpoints de login, logout, me y csrf con la sesión de Django.
  - Grupo "Reporteros"; sólo ellos crean torneos; sólo staff aprueba.
  - Torneos nuevos quedan `pending`; la API pública sólo muestra `approved`; acción en el admin para aprobar en lote.
  - Throttling (límite de peticiones) en login y en creación.
- **Aprendes:** autenticación vs autorización; cookies httpOnly, CSRF y SameSite; sesión vs JWT y cuándo usar cada uno; permisos de DRF; querysets que dependen del usuario.
- **Lista cuando:** alguien sin cuenta no puede publicar y un reporte no aparece hasta que lo apruebas.
- **Entrevista:** "¿Por qué elegiste sesión en vez de JWT?"

### Fase 4 — Frontend conectado a la API (≈2 semanas)

- **Objetivo:** el frontend v1, limpio, hablando con Django.
- **Construyes:**
  - Traer el código de v1 a `frontend/`; sacar PocketBase y `mockData`.
  - Proxy de Vite `/api` → Django (mismo origen también en local).
  - Capa de API: cliente `fetch` con `credentials` y header CSRF; tipos generados con openapi-typescript.
  - TanStack Query para lecturas (cache, carga, errores) y mutations para el reporte.
  - Páginas: Home, Torneos (filtros en la URL), Detalle, Login y Reportar (top 4/8 con `useFieldArray`, errores del servidor mostrados por campo); ruta protegida.
- **Aprendes:** estado del servidor vs estado de UI; por qué no hacer fetch con `useEffect` + `useState`; tipos compartidos entre front y back; formularios dinámicos; manejo de 400/401/403.
- **Lista cuando:** funciona el flujo completo login → reportar → aprobar en admin → aparece en el listado.
- **Entrevista:** "¿Cómo mantienes sincronizados los tipos del frontend con la API?"

### Fase 5 — Dashboard de estadísticas (≈2 semanas)

- **Objetivo:** el corazón del proyecto, y donde más luce tu perfil de datos.
- **Construyes:**
  - Endpoints `/api/stats/...` con agregaciones del ORM: `values()` + `annotate(Count, ...)` agrupando por edición, `Window` si hace falta.
  - Tests que verifiquen las cifras con datos controlados (sabes de antemano cuánto debe dar).
  - Índices en columnas de filtro (fecha, formato) y lectura de `EXPLAIN`.
  - Cache simple (cache de Django, unos minutos) para las consultas pesadas.
  - Frontend: página Meta con Recharts (barras de presencia, línea de tendencia, distribución por color), filtros compartidos en la URL; página por arquetipo.
- **Aprendes:** GROUP BY desde el ORM y cuándo bajar a SQL; índices; cache e invalidación; gráficos que no mienten.
- **Lista cuando:** el dashboard responde a los filtros y los tests confirman los números.
- **Entrevista:** "¿Cómo calculas la presencia en top y qué limitaciones tiene tu dato?"

### Fase 6 — Producción en AWS (≈2 semanas)

- **Objetivo:** la app en internet con HTTPS, con infra 100 % en código.
- **Construyes:**
  - Dockerfile multi-stage de producción (Gunicorn, usuario no root, `collectstatic`) y settings de prod (`DEBUG=False`, `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, cookies `Secure`).
  - Cuenta AWS: MFA en root, usuario IAM administrador con MFA (no usar root), alarma de presupuesto el primer día.
  - Terraform: VPC (subred pública para EC2, privadas para RDS, sin NAT), security groups, RDS, EC2 con rol IAM, ECR, S3 + CloudFront (OAC) con comportamiento `/api/*`, bucket de media para las imágenes de carta clave (`django-storages`), parámetros en SSM.
  - Acceso al servidor con SSM Session Manager (sin puerto 22 abierto).
  - Primer deploy **manual**, entendiendo cada paso, antes de automatizarlo.
- **Aprendes:** VPC, subredes y security groups; roles IAM vs usuarios; mínimo privilegio; cómo CloudFront enruta por path; manejo de secretos; el estado de Terraform.
- **Lista cuando:** la app responde en una URL pública HTTPS y toda la infra sale de `terraform apply`.
- **Entrevista:** "¿Cómo está protegida tu base de datos?"

### Fase 7 — Deploy continuo, observabilidad y pulido para el CV (≈1–2 semanas)

- **Objetivo:** que cada merge a `main` se despliegue solo y que el repo se venda solo.
- **Construyes:**
  - GitHub Actions en merge a `main`: build → push a ECR → deploy vía SSM (pull + migrate + restart); frontend → `s3 sync` + invalidación de CloudFront. Credenciales con OIDC (sin access keys guardadas en GitHub).
  - Logs en CloudWatch, healthcheck `/api/health/` y una alarma básica.
  - README de portafolio: demo en vivo, capturas o GIF, diagrama de arquitectura, decisiones técnicas y cómo correrlo local con un comando.
  - Bonus que pesa mucho: cargar torneos reales de tu escena y conseguir que alguien más reporte.
- **Aprendes:** CI vs CD, OIDC, migraciones durante el deploy, observabilidad mínima, cómo contar el proyecto.
- **Lista cuando:** un PR mergeado llega a producción sin que toques la consola de AWS.

---

## 9. Costos AWS

- Las cuentas nuevas (creadas desde el 15 de julio de 2025) entran al **Free plan**: USD 100 en créditos al registrarse y hasta USD 100 más completando actividades. El plan termina a los 6 meses o cuando se acaban los créditos, lo que ocurra primero. Si ya tuviste una cuenta AWS, no aplica.
- **Ojo:** crear una AWS Organization (o activar IAM Identity Center, que la crea) pasa la cuenta a plan pago y los créditos expiran de inmediato. Por eso usamos un usuario IAM normal.
- Si quieres que la demo siga viva después de los 6 meses, hay que pasar a plan pago. Por eso la arquitectura evita ALB y NAT, y Terraform permite apagar todo cuando no se usa.
- Día 1 en AWS: AWS Budgets con alertas (por ejemplo a USD 5 y USD 15).
- Antes de la Fase 6 hacemos juntos la estimación en AWS Pricing Calculator y verificamos que todos los servicios estén disponibles en el Free plan.

---

## 10. Cómo vamos a trabajar

- Una fase a la vez, en su propia rama (`fase-1-modelos`, …), cerrada con un PR.
- Cada sesión:
  1. Te explico el concepto con un ejemplo mínimo.
  2. Tú escribes el código; cuando el patrón es nuevo te doy el esqueleto o pseudocódigo.
  3. Reviso tu carpeta o tu PR y comento.
  4. Cerramos con 2–3 preguntas para comprobar que se entendió.
- Si escribo un bloque completo, va comentado línea a línea y el siguiente parecido lo escribes tú.
- Las decisiones quedan en `docs/decisiones/` como ADR cortas.
- Commits con convención (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).

---

## 11. Ideas post-MVP

- Parseo de decklists y vista de la lista con la imagen de cada carta.
- Perfiles de jugadores.
- Estadísticas precalculadas con tareas en segundo plano (Django Tasks o Celery) o vistas materializadas.
- Migrar EC2 → ECS Fargate.
- Actualizar a Django 6.2 LTS (abril 2027).
- API pública o export de datos.

---

## Progreso

- [x] Fase 0 — Diseño y setup
- [ ] Fase 1 — Modelos, admin y Postgres local
- [ ] Fase 2 — API REST + tests + CI
- [ ] Fase 3 — Auth, permisos y moderación
- [ ] Fase 4 — Frontend conectado (interfaz lista con datos de prueba en `feat/frontend-rediseno`, con ediciones y carta clave; falta conectarla, ver `docs/frontend-rediseno.md`)
- [ ] Fase 5 — Dashboard
- [ ] Fase 6 — Producción en AWS
- [ ] Fase 7 — CD, observabilidad y pulido
