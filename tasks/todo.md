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
