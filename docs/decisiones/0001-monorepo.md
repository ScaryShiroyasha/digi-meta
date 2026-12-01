# 1. Monorepo para backend, frontend e infraestructura

- **Estado:** Aceptada
- **Fecha:** 2026-11-30

## Contexto
El proyecto tiene tres partes (API en Django, frontend en React,
infraestructura en Terraform) y lo desarrolla una sola persona.
Los cambios suelen tocar más de una parte a la vez (por ejemplo,
un endpoint nuevo y la pantalla que lo usa).

## Decisión
Usar un único repositorio con las carpetas `backend/`, `frontend/`
e `infra/`.

## Consecuencias
- ✅ Un cambio que toca API y frontend va en un solo PR.
- ✅ Un solo lugar para CI, issues y documentación.
- ✅ Quien revise el proyecto ve todo en un repo.
- ⚠️ El CI tiene que filtrar por carpeta para no correr todo en cada cambio.
- ⚠️ Si el proyecto creciera a varios equipos, podría convenir separarlo.