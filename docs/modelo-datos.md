# Modelo de datos

Fuente de verdad del modelo de Digi Meta. Si algo cambia, se actualiza aquí
antes que en el código.

## Diagrama

```mermaid
erDiagram
  STORE ||--o{ TOURNAMENT : organiza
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
  TOURNAMENT {
    int id PK
    int store_id FK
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
| `Color` | Los 7 colores del juego: Red, Blue, Yellow, Green, Black, Purple, White | Datos fijos, se cargan con una migración |
| `Archetype` | Deck con nombre conocido por la comunidad | Relación muchos a muchos con `Color` |
| `Tournament` | Un torneo reportado | `status`: `pending`, `approved` o `rejected` |
| `Placement` | Un puesto del top de un torneo | Tabla de hechos: cada estadística se calcula sobre ella |

**Formatos de torneo:** Store Tournament, Evo-Cup, Regional, Finals, Casual,
Regulation Battle.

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
