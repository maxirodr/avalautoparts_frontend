# Cómo contribuir

Ramas desde `main`, un PR por tarea, commits convencionales en inglés (`feat:`, `fix:`, `refactor:`, `chore:`, `test:`).

## Checklist del PR

**Verificación**

- [ ] `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` y `npm run e2e` en verde.
- [ ] Probado en escritorio **y** en celular (proyecto Playwright `celular` o el dispositivo real).

**Código**

- [ ] Sin `any` ni casts `as`: lo que entra de afuera se valida con zod.
- [ ] Ningún archivo pasa ~200 líneas.
- [ ] Nombres según el glosario (ADR-001); si apareció un sustantivo nuevo, se agregó al glosario.
- [ ] Ningún `catch` que se trague el mensaje del error.

**Permisos y reglas**

- [ ] Cada pantalla nueva está detrás de `<RequirePermission permission="modulo.accion">`.
- [ ] No hay nombres de rol en el código; solo strings de permiso.
- [ ] El formulario valida forma; ninguna regla de negocio del backend duplicada en el front.

**Pantallas**

- [ ] Resuelve carga, vacío, error y sin permiso.
- [ ] Si es una carga larga, guarda borrador automático y lo limpia al enviar.
- [ ] Botones y campos ≥ 48px; usable con guantes y sin hover.
- [ ] Ningún texto visible con códigos internos (P-XX, D-XXX, RN-XX, ADR-XXX), "en negro" ni "Ruta 3".

**Tests y datos**

- [ ] Al menos un test funcional y un E2E del camino feliz por feature, con nombres que digan la regla.
- [ ] Fixtures inventados: ningún dato real del cliente.
- [ ] El README del módulo se actualizó con sus reglas y las secciones del documento que cubre.
