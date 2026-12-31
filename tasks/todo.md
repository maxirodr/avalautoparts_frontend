# Sprint 0 — Base técnica del frontend

- [x] Vite + React 19 + TS strict, ESLint (sin any, sin casts, jsx-a11y, react-hooks), Prettier
- [x] Estructura app / features (14 módulos con README) / shared
- [x] React Router 8 + RequirePermission + PermissionsContext + estados de pantalla
- [x] apiRequest (CSRF Sanctum, sobre, 401/403/419/422 tipados, zod en el borde) + TanStack Query
- [x] Formularios: useZodForm + applyValidationErrors
- [x] Proxy Vite /api y /sanctum, .env.example
- [x] Tokens de diseño mínimos (táctil 48px)
- [x] useDraftAutosave + loadDraft/clearDraft con versionado
- [x] Vitest (guard, cliente HTTP, borradores) + Playwright (escritorio + Pixel 7)
- [x] CI GitHub Actions
- [x] CLAUDE.md + CONTRIBUTING.md

## Revisión

typecheck, lint, test (17/17), build y e2e (4/4) en verde. Sin commits: los hace el líder.

---

# Línea G (front) — Entrega 2 · Stock del depósito

Rama `feat/e2-stock-deposito-ui`. Contrato: rama `feat/e2-stock-deposito` del backend (`app/Modules/Stock/Http/routes.php`).

## Hecho

- [x] Pantalla **Depósito** (`/stock/deposito`) contra las rutas reales: sueltas, lote de un vehículo por RP, recibir, pegar la oblea que el ente le asignó, ubicar en estantería, oblea perdida y corrección de pieza equivocada con motivo.
- [x] La oblea que no es de la pieza no se toma: el motivo del servidor se ve al lado del campo y la pieza no se ubica.
- [x] La capacidad de la estantería informa y no frena.
- [x] Carga, vacío, error y sin permiso; celular y computadora (táctil 48px).
- [x] Entrada «Depósito» en el menú y ruta con guard: `stock.deposito`, `stock.pegar_oblea` o `stock.consultar_todo`.
- [x] Esquemas zod alineados con `DepositoQuery::filas()` y las respuestas de `DepositoController`.
- [x] Vitest (`deposito/*.test.ts(x)`, menú) y Playwright (`e2e/deposito.spec.ts`, escritorio y celular): camino feliz, oblea ajena, oblea perdida y sin permiso.
- [x] `e2e-real`: «Depósito» en el menú esperado de Depósito y logística y `stock/deposito` entre las pantallas que los demás no abren. **Sin correr** (pide backend y base).
- [x] `e2e/sin-conexion.spec.ts`: esperaba poco antes de cortar la señal y fallaba casi siempre en esta máquina; ahora espera a que vuelva la búsqueda.

## Hecho, segunda tanda (31-dic, contra el backend terminado)

- [x] `donde` siempre en palabras en las filas del depósito: tipos, pantalla y pruebas.
- [x] **Dar de alta una pieza** con o sin documentación: botón en Depósito (`stock.deposito`), vehículo por RP, pieza del catálogo, estado obligatorio, estantería opcional y hasta tres fotos después. Vitest + `e2e/deposito-alta.spec.ts` (H-LOG-05, H-LOG-04).
- [x] **Movimiento entre sucursales** (`/stock/movimientos`, `/nuevo`, `/:remito`): lista con filtro por lugar y sentido, armar, cambiar piezas en preparación, descartar, despachar (toma número), ver e imprimir, y recepción pieza por pieza con borrador automático. Entrada «Movimientos». Vitest + `e2e/movimientos.spec.ts` (H-LOG-08, H-LOG-09).
- [x] **Control de faltantes** (`/stock/faltantes`): resumen, por resolver / resueltos y resolución (corregir ubicación, baja, apareció). Entrada «Faltantes». **«Registrar un faltante»** en la ficha de la pieza, con motivo y foto opcional. Vitest + `e2e/faltantes.spec.ts` (H-SUP-19, H-BUS-06, H-LOG-10).
- [x] `e2e-real`: «Movimientos» en el menú de Depósito y logística, «Faltantes» en el de Supervisión, las dos rutas entre las que los demás no abren y en el recorrido de solo lectura. **Sin correr** (pide backend y base).

## Pendiente

- [ ] Puerta de stock con los 12 usuarios y `e2e:real` de las tres pantallas nuevas (no se corrieron: piden backend y base).
- [ ] **Aprobar / rechazar el ajuste que nace del rechazo de una orden** (boceto del control de faltantes): el servidor no tiene esa ruta; es de Órdenes. Hoy la diferencia se ve «Esperando aprobación» y sin botón.
- [ ] El remito muestra el estado de conservación de cada pieza; el boceto muestra «Vendible», que el servidor no manda. Tampoco manda quién va a recibir antes de que se reciba.
- [ ] Las palabras de los estados del remito y del faltante están escritas en el front (`movimientos/remito.ts`, `faltantes/faltante.ts`); el servidor las tiene configurables y no las manda en estas respuestas.
- [ ] «Registrar un faltante» necesita señal: no entra en la cola sin conexión del predio. Decidir si hace falta.
- [ ] El faltante se registra solo desde la ficha de la pieza: a la ficha se llega con `stock.consultar` o `stock.deposito`. Quien tuviera solo `stock.registrar_faltante` no tendría por dónde.
- [ ] El remito se imprime recién cuando tiene número; el boceto ofrece imprimirlo en preparación.

---

# Línea F (front) — Entrega 2 · Órdenes de desarme

Rama `feat/e2-ordenes-ui` (sale de `feat/e2-stock-deposito-ui`). Contrato: rama `feat/e2-ordenes` del backend (`app/Modules/Ordenes/Http/routes.php` y la tabla de `tasks/todo.md` «Línea F»).

## Hecho

- [x] **Consulta al buscador** (`/ordenes/consultas`, `/ordenes/consultas/:consulta`): sale desde la ficha de la pieza, hilo vendedor ↔ buscador con foto y «tardó N min»; el vendedor la cierra o pasa al pedido de desarme (queda atado a la consulta); el buscador responde y confirma ahí la pieza sugerida. H-VEN-06, H-BUS-02, 03, 05, 08.
- [x] **Pedido de desarme** (`/ordenes/pedido`): equipo que la recibe y condición de entrega a la vista, nota, persona puntual, sucursal de retiro, «cliente esperando» con «N de M» y el aviso de que pasarlo pide autorización, trámite sin finalizar → espera autorización, bloqueo del vehículo y pieza no pedible con el motivo del servidor. H-VEN-07, 09, 24, 25.
- [x] **Mi trabajo de hoy** (`/ordenes/trabajo`): la misma pantalla para buscador y desarmador, pensada para el celular: RP, lugar, prioridad, condición de entrega, nota; «La hago», «Lista», «Rechazar»; consultas por responder arriba. H-BUS-01, 04, H-PRE-11, 12, 13, 15, 17.
- [x] **Rechazo con motivo**: motivo obligatorio, comentario si es «otro», foto opcional; después muestra cómo quedó el ajuste de stock según el servidor. H-PRE-14, 16, H-BUS-09.
- [x] **Tablero** (`/ordenes`): cada vendedor las suyas, supervisión todas (con quién la pidió), hace cuánto, demoradas y reasignar. H-VEN-10, H-SUP-14.
- [x] Menú («Mi trabajo de hoy», «Consultas al buscador», «Órdenes de desarme») y accesos del inicio (`trabajo_del_dia`, `consultas_buscador`, `ordenes_desarme`), cada uno con su permiso.
- [x] La pantalla de configuración de estanterías pasa a llamarse «Estanterías» en el menú y en el título (decisión del lead); «Depósito» queda para la pantalla de trabajo.
- [x] Carga, vacío, error y sin permiso en las cinco pantallas; táctil de 48 px; sin desborde horizontal en el celular.
- [x] Vitest (39 pruebas nuevas) y Playwright con la API simulada (`e2e/ordenes-*.spec.ts`, 18 pruebas × escritorio y celular).
- [x] `e2e-real`: menús y accesos esperados de Predio, Buscador (abre en «Mi trabajo de hoy»), Vendedor y Supervisión; las rutas de órdenes entre las que los demás no abren. **Sin correr** (pide backend y base).

## Pendiente

- [ ] `e2e:real` y la puerta de Órdenes (`e2e-real/puertas/ordenes*`): no se escribieron los escenarios ni se corrió nada contra el backend real.
- [ ] **Aprobar / rechazar el ajuste desde el control de faltantes**: la fila que espera aprobación ya muestra «Aprobar el ajuste o rechazarlo» y lleva al pedido de autorización cuando el servidor manda `autorizacion_uuid` y `puede_resolver_ajuste: true` (Vitest y `e2e/faltantes.spec.ts`). Los dos campos se tomaron del backend todavía sin commitear: confirmar los nombres cuando se publique; si no llegan, la fila queda como antes.
- [ ] H-SUP-07, 08 y 10 (autorizar la prioridad, el desarme con trámite sin finalizar y el ajuste de stock) se resuelven en la bandeja de autorizaciones que ya existe; no tienen pantalla ni prueba propia en este módulo. El pedido de autorización no enlaza a la orden (no hay pantalla de una orden sola).
- [ ] No hay cola sin conexión para «La hago» / «Lista» / «Rechazar», ni borrador automático en el pedido (es corto). Decidir si hace falta en el predio.

## Diferencias con los bocetos, el documento y el backend

- La consulta y el pedido salen de la ficha de una pieza cargada. El boceto 53 permite consultar por una pieza que no está en el stock: no hay cómo elegir el vehículo ni la pieza del catálogo desde el mostrador.
- `GET ordenes/pedido/opciones` pide `ordenes.crear`: quien tuviera solo `ordenes.consultar` no puede lanzar una consulta (de ahí sale la pieza del catálogo). En la matriz inicial el Vendedor tiene los dos.
- Las palabras de los estados de la orden y de la consulta, y los motivos de rechazo, están escritos en el front (`textos.ts`, `RechazarOrdenDialog.tsx`): el servidor no los manda en estas respuestas.
- Boceto 52: filtros laterales con cantidades (estado, equipo, prioridad), totales de cabecera y «Exportar a Excel»: el servidor no da cantidades ni exportación. El tablero tiene tres solapas: abiertas, demoradas, listas y rechazadas.
- Boceto 53: cantidades por estado y «buscador que la recibe»: el servidor no los manda (la consulta le llega al buscador del lugar, sin persona hasta que alguien responde).
- Boceto 51: «esta pieza ya está en el depósito», cliente y vehículo como listas: el cliente es texto libre y el vehículo viene elegido desde la ficha.
- La respuesta de `POST ordenes` no dice si se pidió la autorización de la prioridad: la pantalla lo deduce de que se pidió «cliente esperando» y la orden volvió sin la marca.
- Boceto 54: el aviso «corrige el stock» por motivo es regla del servidor; el diálogo avisa en general y, ya rechazada, muestra lo que el servidor contesta (`ajuste_etiqueta`).
- El rechazo es un diálogo sobre «Mi trabajo de hoy», no una pantalla aparte: un paso menos con guantes.
