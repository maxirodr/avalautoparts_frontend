# Casos

Alta del vehículo, RP, ficha, documentos, traslados, bateas, pagos y gastos del vehículo.

- **Documento del sistema:** §6.1 (`C:\NexoSmart\Projects\avalautoparts\docs\sdr\sdr-final.md`). Pantallas: Anexo C · C.1.
- **Permisos:** strings `casos.<accion>` que define el backend (ej. `casos.ver`). Nunca nombres de rol.
- **Estado:** vacío (Sprint 0).

## Estructura (crear al necesitarla)

```
casos/
  pages/       una pantalla por tarea, cada una con carga / vacío / error / sin permiso
  components/  piezas visuales del módulo
  hooks/       use* con TanStack Query (queries y mutations)
  api/         llamadas con apiRequest + esquemas zod de la respuesta
  schemas/     esquemas zod de formularios (forma, no reglas de negocio)
  routes.tsx   rutas lazy del módulo, cada una envuelta en <RequirePermission>
```

## Reglas del módulo

_Se completan con la primera pantalla: qué decide el backend, qué carga es larga (borrador automático), qué se usa en el celular._
