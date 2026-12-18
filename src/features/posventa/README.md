# Posventa

Garantías, reclamos con su recorrido, devoluciones y cambios, conformidad de la entrega.

- **Documento del sistema:** §6.8 (`C:\NexoSmart\Projects\avalautoparts\docs\sdr\sdr-final.md`). Pantallas: Anexo C · C.8.
- **Permisos:** strings `posventa.<accion>` que define el backend (ej. `posventa.ver`). Nunca nombres de rol.
- **Estado:** vacío (Sprint 0).

## Estructura (crear al necesitarla)

```
posventa/
  pages/       una pantalla por tarea, cada una con carga / vacío / error / sin permiso
  components/  piezas visuales del módulo
  hooks/       use* con TanStack Query (queries y mutations)
  api/         llamadas con apiRequest + esquemas zod de la respuesta
  schemas/     esquemas zod de formularios (forma, no reglas de negocio)
  routes.tsx   rutas lazy del módulo, cada una envuelta en <RequirePermission>
```

## Reglas del módulo

_Se completan con la primera pantalla: qué decide el backend, qué carga es larga (borrador automático), qué se usa en el celular._
