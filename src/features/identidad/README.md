# Identidad

Ingreso, usuarios, roles, la matriz de permisos editable, registro de actividad, horarios de acceso. Es quien alimenta la sesión: tras leer el usuario autenticado llama a `useSessionActions().signIn(permisos)`.

- **Documento del sistema:** §5 (`C:\NexoSmart\Projects\avalautoparts\docs\sdr\sdr-final.md`). Pantallas: Anexo C · C.0, C.11.
- **Permisos:** strings `identidad.<accion>` que define el backend (ej. `identidad.ver`). Nunca nombres de rol.
- **Estado:** vacío (Sprint 0).

## Estructura (crear al necesitarla)

```
identidad/
  pages/       una pantalla por tarea, cada una con carga / vacío / error / sin permiso
  components/  piezas visuales del módulo
  hooks/       use* con TanStack Query (queries y mutations)
  api/         llamadas con apiRequest + esquemas zod de la respuesta
  schemas/     esquemas zod de formularios (forma, no reglas de negocio)
  routes.tsx   rutas lazy del módulo, cada una envuelta en <RequirePermission>
```

## Reglas del módulo

_Se completan con la primera pantalla: qué decide el backend, qué carga es larga (borrador automático), qué se usa en el celular._
