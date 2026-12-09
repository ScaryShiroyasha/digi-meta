# Modelo de datos

Fuente de verdad del modelo de Digi Meta. Si algo cambia, se actualiza aquí
antes que en el código.

> **Diciembre 2026:** se agregan la tabla `Edition`, la edición de cada torneo
> y la imagen de carta clave de cada arquetipo
> ([ADR 0003](decisiones/0003-ediciones-e-imagenes.md), propuesta). El frontend
> ya las usa con datos de prueba; en el backend están pendientes.

## Diagrama

```mermaid
erDiagram
  STORE ||--o{ TOURNAMENT : organiza
  EDITION ||--o{ TOURNAMENT : "define el formato de"
  USER ||--o{ TOURNAMENT : reporta
  TOURNAMENT ||--|{ PLACEMENT : tiene
  ARCHETYPE |o--o{ PLACEMENT : "se juega en"
  ARCHETYPE }o--o{ COLOR : usa

  STORE {
    int id PK
    string name UK
    string city
    bool is_active
  }
  USER {
    int id PK
    string username UK
  }
  EDITION {
    int id PK
    string code UK "BT-26"
    string name "Timeless Bonds"
    string slug UK
    date release_date
  }
  TOURNAMENT {
    int id PK
    int store_id FK
    int edition_id FK
    int reporter_id FK
    date date
    string format
    int participants
    string status
  }
  PLACEMENT {
    int id PK
    int tournament_id FK
    int position
    string player_name "opcional"
    int archetype_id FK "nulo si es rogue"
    string rogue_name
    string decklist_url "opcional"
  }
  ARCHETYPE {
    int id PK
    string name UK
    string slug UK
    string key_card "opcional, p. ej. BT26-082"
    string image "opcional, ImageField"
  }
  COLOR {
    int id PK
    string name UK
  }
```

## Tablas

| Tabla | Qué representa | Notas |
|---|---|---|
| `Store` | Tienda que organiza torneos | `name` único |
| `Edition` | Edición (set) que define el formato de juego | `code` y `slug` únicos; rige desde `release_date` hasta que sale la siguiente |
| `Color` | Los 7 colores del juego: Red, Blue, Yellow, Green, Black, Purple, White | Datos fijos, se cargan con una migración |
| `Archetype` | Deck con nombre conocido por la comunidad | Relación muchos a muchos con `Color`; carta clave e imagen opcionales |
| `Tournament` | Un torneo reportado | `status`: `pending`, `approved` o `rejected`; FK a la `Edition` jugada |
| `Placement` | Un puesto del top de un torneo | Tabla de hechos: cada estadística se calcula sobre ella |

**Tipos de torneo** (campo `format`): Store Tournament, Evo-Cup, Regional,
Finals, Casual, Regulation Battle. No confundir con la **edición**, que es el
formato de juego (BT-25, BT-26...).

## Reglas de validación

- El top tiene **4, 8 o 16** puestos, y nunca más que los participantes.
  Tops más grandes (top 32) quedan fuera por ahora.
- Las posiciones van de 1 a N, consecutivas y sin repetir
  (único por `tournament` + `position`).
- `player_name` es **opcional**: a veces no se sabe o el jugador no quiere
  aparecer.
- Deck *rogue*: `archetype` vacío y `rogue_name` obligatorio. Deck conocido:
  al revés.
- La fecha del torneo no puede ser futura.
- La edición tiene que haber salido a más tardar el día del torneo
  (`edition.release_date` ≤ `date`). El formulario propone la vigente en
  esa fecha.

## Colores y categoría

- Cada arquetipo guarda **todos** sus colores (relación muchos a muchos).
- La categoría **no se guarda, se calcula** a partir de la cantidad de colores:

| Colores | Categoría |
|---|---|
| 1 | Mono |
| 2 | Dual |
| 3 o más | Multicolor |

- En el gráfico por color, los decks Mono y Dual suman a cada uno de sus
  colores; los Multicolor van en su propia barra.
