# Predio

Recepción, ubicación (predio + zona + sector), fotos, apto / no apto, ocupación. Se usa en el celular.

- **Documento del sistema:** §6.2 (`C:\NexoSmart\Projects\avalautoparts\docs\sdr\sdr-final.md`). Pantallas: Anexo C · C.3.
- **Permisos:** strings `predio.<accion>` que define el backend (ej. `predio.ver`). Nunca nombres de rol.
- **Estado:** recepción y cambio de lugar en el celular (con y sin señal), ocupación, recepciones del día, y zonas con sus sectores (Entrega 1).

## Estructura (crear al necesitarla)

```
predio/
  pages/       una pantalla por tarea, cada una con carga / vacío / error / sin permiso
  components/  piezas visuales del módulo
  hooks/       use* con TanStack Query (queries y mutations)
  api/         llamadas con apiRequest + esquemas zod de la respuesta
  schemas/     esquemas zod de formularios (forma, no reglas de negocio)
  routes.tsx   rutas lazy del módulo, cada una envuelta en <RequirePermission>
```

## Reglas del módulo

- La recepción se guarda siempre en la cola del equipo (`@/shared/offline/cola`) y de ahí sale; `uuid` nace en el celular y el servidor no duplica. Nunca se llama al `POST` directo desde la pantalla.
- Si es apto, si el sector está lleno y qué piezas lleva lo decide el servidor. Sin señal se usan los datos guardados (hasta 12 h) y se dice de cuándo son.
- Lo que el servidor rechaza vuelve por `recepcion/corregir/:envio`, con todo lo cargado.
- `components/ElegirSector` es el mismo para recibir y para cambiar de lugar.
- `/recepciones` no lleva `<RequirePermission>`: la abre administración y también quien planifica; lo decide el 403 del servidor.
- «Compactar» en «Cambiar de lugar» y en «¿Dónde está?» es de Stock (`@/features/stock/compactacion/CompactarDesdeElPatio`) y sale solo con `stock.compactar`. Marcarlo no libera el sector: se libera cuando se lo llevan.
- El tope lo controla el servidor. Bajarlo no mueve a nadie: solo deja de ofrecer ese lugar.
