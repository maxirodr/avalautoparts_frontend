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

## Pendiente (cada uno espera su ruta en el servidor)

- [ ] **Dar de alta una pieza** — `GET stock/deposito/alta/opciones?rp=` y `POST stock/deposito/{deposito}/piezas`. El diálogo está escrito (`AltaDePiezaDialog`, `BuscarVehiculoDeAlta`, `altaForm`) y sin botón. Al llegar las rutas: revisar los esquemas contra la respuesta real, volver a poner el botón en `DepositoPage`, tests.
- [ ] **Movimientos entre sucursales** (`/stock/movimientos`, ya reservada en `rutasDeStock.ts`) — `stock/remitos`: listado, detalle, `piezas-para-mover`, alta, `PUT piezas`, `despacho` y `recepcion`. Permisos `stock.mover` y `stock.recibir_movimiento`. Sin pantalla todavía.
- [ ] **Control de faltantes** (`/stock/faltantes`, reservada) — resumen, listado y resolución de faltantes (rutas sin definir en el servidor). Permiso `stock.resolver_faltante`. Sin pantalla todavía.
- [ ] **«Registrar un faltante» en la ficha de la pieza** — el `POST` del faltante (con foto, multipart; ruta sin definir). Permiso `stock.registrar_faltante`.
- [ ] `GET stock/depositos` no admite `stock.pegar_oblea`: quien solo pega obleas trabaja en la sucursal de su sesión, sin lista de depósitos. El backend ya lo tiene anotado (también para `stock.resolver_faltante`).
- [ ] La diferencia entre lo que bajó y lo que dice el sistema, con motivo y quién la cargó: llega con los faltantes.
- [ ] Puerta de stock con los 12 usuarios y `e2e:real` del depósito, cuando el backend cierre.
