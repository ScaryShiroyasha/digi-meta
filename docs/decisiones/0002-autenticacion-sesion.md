# 2. Autenticación con sesión de Django (no JWT)

- **Estado:** Aceptada
- **Fecha:** 2026-12-01

## Contexto
El frontend (React, desde S3) y la API (Django, desde EC2) se sirven
bajo un mismo dominio a través de CloudFront. Para el navegador es un
solo sitio, así que una cookie llega a la API sin configuración extra
(en local, el proxy de Vite replica lo mismo). Por ahora el único
cliente de la API es el frontend en el navegador.

## Decisión
Usar la autenticación por sesión que trae Django: después del login,
el navegador guarda una cookie `sessionid` HttpOnly y la envía en cada
petición. No usamos JWT.

## Consecuencias
- ✅ Seguridad: la cookie es HttpOnly, así que un script inyectado (XSS)
  no puede leerla ni robarla. Además, una sesión se puede cerrar al
  instante desde el servidor.
- ✅ Simplicidad: viene incluida en Django; no hay librerías extra ni
  manejo de expiración de tokens en el frontend.
- ⚠️ Hay que protegerse de CSRF: el frontend debe enviar el header
  `X-CSRFToken` en cada POST, PUT y DELETE, y la cookie usa
  `SameSite=Lax`. Django trae la protección; nos toca usarla bien.
- ⚠️ Si en el futuro hay clientes fuera del navegador (app móvil,
  terceros), habrá que reevaluar y probablemente agregar autenticación
  por token para esos clientes, en una nueva ADR.