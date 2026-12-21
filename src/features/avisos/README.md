# Avisos

Avisos dentro del sistema para todos; correo opcional por usuario.

- **Documento del sistema:** §4 (transversal) (`C:\NexoSmart\Projects\avalautoparts\docs\sdr\sdr-final.md`). Pantallas: Anexo C.
- **Permisos:** `avisos.configurar` (correo de cada persona) y `parametros.editar` (textos); la bandeja es de cualquiera con sesión. Nunca nombres de rol.
- **Estado:** campana, bandeja, avisos por correo (propio y de cada persona) y textos de los avisos (Entrega 1). Pendiente: a quién le llega cada aviso por compañía (espera al módulo Casos).

## Estructura (crear al necesitarla)

```
avisos/
  pages/       una pantalla por tarea, cada una con carga / vacío / error / sin permiso
  components/  piezas visuales del módulo
  hooks/       use* con TanStack Query (queries y mutations)
  api/         llamadas con apiRequest + esquemas zod de la respuesta
  schemas/     esquemas zod de formularios (forma, no reglas de negocio)
  routes.tsx   rutas lazy del módulo, cada una envuelta en <RequirePermission>
```

## Reglas del módulo

- La campana pregunta cada 30 s con el ETag anterior: un 304 deja lo que ya se veía.
- Un aviso enlaza a su origen solo si la pantalla existe: y la persona puede abrirla: cada módulo suma su destino en `origenDelAviso.ts`.
- Lo que va entre llaves en un texto lo completa el servidor.
