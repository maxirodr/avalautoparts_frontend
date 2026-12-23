# Stock

Piezas con y sin documentación, depósitos y estanterías, remitos internos, faltantes, compactación, el vehículo partido.

- **Documento del sistema:** §6.4 (`C:\NexoSmart\Projects\avalautoparts\docs\sdr\sdr-final.md`). Pantallas: Anexo C · C.4.
- **Permisos:** strings `stock.<accion>` que define el backend (ej. `stock.ver`). Nunca nombres de rol.
- **Estado:** consulta del mostrador, ficha de la pieza, confirmación de las piezas sugeridas y estanterías (Entrega 1).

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

- Lo que se escribe de corrido lo entiende `mostrador/leerBusqueda.ts` con las opciones que manda el servidor; lo que no se reconoce se dice, nunca se ignora.
- La búsqueda vive en la dirección: al volver de la ficha sigue ahí.
- `/stock/piezas/:pieza` no lleva `<RequirePermission>`: también la abre el depósito; lo decide el 403 del servidor.
- Todavía no hay precios ni reservas (Entrega 3): no se muestra un lugar vacío para ellos.
- La tanda de piezas sugeridas manda solo lo que se marcó; la foto de cada pieza sale en el momento, sin esperar a la tanda.
- `/stock/depositos` tampoco lleva `<RequirePermission>`: la abren quien arma las estanterías y quien trabaja en el depósito.
