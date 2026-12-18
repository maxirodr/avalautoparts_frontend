# Stock

Piezas con y sin documentación, depósitos y estanterías, remitos internos, faltantes, compactación, el vehículo partido.

- **Documento del sistema:** §6.4 (`C:\NexoSmart\Projects\avalautoparts\docs\sdr\sdr-final.md`). Pantallas: Anexo C · C.4.
- **Permisos:** strings `stock.<accion>` que define el backend (ej. `stock.ver`). Nunca nombres de rol.
- **Estado:** vacío (Sprint 0).

## Estructura (crear al necesitarla)

```
stock/
  pages/       una pantalla por tarea, cada una con carga / vacío / error / sin permiso
  components/  piezas visuales del módulo
  hooks/       use* con TanStack Query (queries y mutations)
  api/         llamadas con apiRequest + esquemas zod de la respuesta
  schemas/     esquemas zod de formularios (forma, no reglas de negocio)
  routes.tsx   rutas lazy del módulo, cada una envuelta en <RequirePermission>
```

## Reglas del módulo

_Se completan con la primera pantalla: qué decide el backend, qué carga es larga (borrador automático), qué se usa en el celular._
