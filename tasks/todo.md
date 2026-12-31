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

## Hecho, segunda tanda (31-dic, contra `feat/e2-integracion` del backend)

- [x] **Contrato de Órdenes**: el pedido usa `puede.consultar` / `puede.pedir` (quien solo consulta lanza la consulta); `autorizaciones_pendientes` reemplaza lo que se deducía; las palabras de estados y motivos son las del servidor; la orden muestra lo que espera y su pedido a las grúas; pantalla de una orden sola (`/ordenes/ver/:orden`) y enlace desde la autorización (`sujeto`). H-VEN-06, 07, 10, 24, 25, H-SUP-07, 08, 10.
- [x] **Aviso de stock existente** en el pedido (`stock_existente`, `seguir_igual`, 422 tratado como aviso). H-VEN-08.
- [x] **Códigos de equivalencia** (`/stock/equivalencias`): lista, búsqueda, alta, edición, baja y rango de años con `stock.equivalencias`; solo lectura para quien consulta; menú «Equivalencias». Equivalentes de otros modelos en el mostrador. H-VEN-05, 08.
- [x] **Pedidos a las grúas** (`/ordenes/movimientos`): por hacer y cerrados, estado, responsable y «Lo tomo». H-LOG-12.
- [x] **Vehículo partido** (`/stock/vehiculos/:caso`): tres grupos, partir, ubicar cada parte, cambiar una pieza de grupo; solapa «Vehículos partidos» del depósito; `grupo` y `donde: "estructura"` en ficha y mostrador; una entrada por parte en el sector del predio. H-LOG-07.
- [x] **Planilla del buscador**: sale sola de `GET importacion/tipos`; prueba y avisos en palabras. H-SIS-16.
- [x] **Los más desarmados** (`/ordenes/mas-desarmados`), solo lectura. H-SUP-17.
- [x] `e2e-real`: menús esperados de Vendedor, Buscador, Depósito y Supervisión con las entradas nuevas, y las rutas nuevas entre las que los demás no abren. **Sin correr.**

## Pendiente

- [x] **Compactación** y la **pantalla de logística completa**: hechas en la tercera tanda (abajo).
- [x] (Hecho en la tercera tanda.) El pedido no mostraba en qué parte del vehículo partido está cada pieza (`parte`, `donde_esta` por pieza en `pedido/opciones`), ni el tablero la `parte` de la orden.
- [ ] La lista de pedidos a las grúas no deja registrar que el vehículo llegó: se cierra sola cuando lo ubican desde «Cambiar de lugar». No hay endpoint para cancelarla.
- [ ] La puerta (`e2e-real/puertas`) no tiene escenarios de equivalencias, vehículo partido, pedidos a las grúas ni más desarmados.
- [ ] `e2e:real` y la puerta de Órdenes (`e2e-real/puertas/ordenes*`): no se escribieron los escenarios ni se corrió nada contra el backend real.
- [ ] **Aprobar / rechazar el ajuste desde el control de faltantes**: la fila que espera aprobación ya muestra «Aprobar el ajuste o rechazarlo» y lleva al pedido de autorización cuando el servidor manda `autorizacion_uuid` y `puede_resolver_ajuste: true` (Vitest y `e2e/faltantes.spec.ts`). Los dos campos se tomaron del backend todavía sin commitear: confirmar los nombres cuando se publique; si no llegan, la fila queda como antes.
- [ ] No hay cola sin conexión para «La hago» / «Lista» / «Rechazar», ni borrador automático en el pedido (es corto). Decidir si hace falta en el predio.

## Diferencias con los bocetos, el documento y el backend

- La consulta y el pedido salen de la ficha de una pieza cargada. El boceto 53 permite consultar por una pieza que no está en el stock: no hay cómo elegir el vehículo ni la pieza del catálogo desde el mostrador.
- Las opciones de motivo del diálogo de rechazo y los nombres de las solapas (consultas, tablero, pedidos a las grúas) siguen escritos en el front: `GET etiquetas-estado` pide `parametros.editar` o `identidad.consultar`, que quien rechaza no tiene. Lo ya rechazado se muestra con `motivo_etiqueta` del servidor.
- Boceto 52: filtros laterales con cantidades (estado, equipo, prioridad), totales de cabecera y «Exportar a Excel»: el servidor no da cantidades ni exportación. El tablero tiene tres solapas: abiertas, demoradas, listas y rechazadas.
- Boceto 53: cantidades por estado y «buscador que la recibe»: el servidor no los manda (la consulta le llega al buscador del lugar, sin persona hasta que alguien responde).
- Boceto 51: cliente y vehículo como listas: el cliente es texto libre y el vehículo viene elegido desde la ficha.
- Boceto 54: el aviso «corrige el stock» por motivo es regla del servidor; el diálogo avisa en general y, ya rechazada, muestra lo que el servidor contesta (`ajuste_etiqueta`).
- El rechazo es un diálogo sobre «Mi trabajo de hoy», no una pantalla aparte: un paso menos con guantes.
- Equivalentes en el mostrador: el servidor pide pieza, modelo y año exactos; con una búsqueda más amplia (solo la pieza, o por RP) no hay equivalentes que mostrar y la pantalla lo dice.
- Vehículo partido: el documento habla de ubicar la cabina «en el depósito»; el servidor acepta sector del predio o lugar del depósito para cualquiera de las dos partes, y así quedó. No hay cómo deshacer una partición.
- La pantalla de equivalencias no tiene boceto: se armó como las demás tablas de configuración (Estanterías).
- Los más desarmados: el documento la ubica «dentro del tablero»; quedó como pantalla propia porque sus permisos (`ordenes.ver_todas` o `casos.logistica`) no son los del tablero.

## Hecho, tercera tanda (31-dic, contra `feat/e2-integracion` del backend, `27a4be8`)

- [x] **Compactación** (`/stock/compactacion`, `/stock/compactacion/vehiculos/:caso`): candidatos con sus cuentas y lo que les falta, marcar listo para compactar desde la lista, desde el patio («Cambiar de lugar» y «¿Dónde está?») y desde logística con «¿está seguro?» y motivo, los que esperan autorización, registrar que se lo llevaron, y el vehículo con lo que sigue puesto, lo faltante y lo que queda en el depósito. E2-STK-05; H-LOG-15, 16, 17, 20, 22; H-SUP-11; H-ADM-26.
- [x] **Pantalla de logística completa** (`/logistica`): por vehículo, cuánto le queda por desarmar y sus pedidos a las grúas con estado y responsable; «Mandar al desarme de interior» y «Mandar a compactar», cada uno con su permiso; los más desarmados arriba. Si falla una lectura secundaria la lista sigue y se dice qué faltó. E2-CAS-01; H-LOG-14, H-LOG-22, H-SUP-17.
- [x] **La parte del vehículo partido a la vista** en el pedido, el tablero, «Mi trabajo de hoy», la orden sola y los pedidos a las grúas (`parte`); `vehiculo_para_compactar` en el pedido y `vehiculo_partido` al corregir el tipo en el caso muestran el motivo del servidor. E2-STK-06.
- [x] Vitest y Playwright con la API simulada: `e2e/compactacion.spec.ts`, `e2e/compactacion-patio.spec.ts`, `e2e/logistica-completa.spec.ts`, `e2e/ordenes-vehiculo-partido.spec.ts`.
- [x] `e2e-real`: «Compactación» en el menú esperado de Predio, Depósito y logística y Supervisión (según `MatrizInicialSeeder`), y `stock/compactacion` entre las rutas que los demás no abren. **Sin correr** (pide backend y base).

---

# Entrega 2 — estado del front

Rama `feat/e2-ordenes-ui`. Contrato: `feat/e2-integracion` del backend (`27a4be8`). Todo probado con Vitest y con Playwright contra la API simulada; **nada se corrió contra el backend real** (`e2e:real` y la puerta piden backend y base).

## Pantallas de la entrega

| Pantalla                                | Ruta                                                 | La abre quien tiene                                                                     |
| --------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Depósito (recibir, oblea, ubicar, alta) | `/stock/deposito`                                    | `stock.deposito`, `stock.pegar_oblea` o `stock.consultar_todo`                          |
| Movimientos entre sucursales            | `/stock/movimientos`, `/stock/movimientos/:remito`   | `stock.mover`, `stock.recibir_movimiento` o `stock.consultar_todo`                      |
| Armar un movimiento                     | `/stock/movimientos/nuevo`                           | `stock.mover`                                                                           |
| Control de faltantes                    | `/stock/faltantes`                                   | `stock.resolver_faltante` o `stock.consultar_todo`                                      |
| Equivalencias                           | `/stock/equivalencias`                               | `stock.consultar`, `stock.consultar_todo` o `stock.equivalencias` (este último edita)   |
| Vehículo partido                        | `/stock/vehiculos/:caso`                             | `stock.consultar`, `stock.deposito` o `stock.consultar_todo` (partir: `stock.deposito`) |
| Compactación                            | `/stock/compactacion`                                | `stock.compactar`, `stock.autorizar_compactacion` o `predio.cambiar_ubicacion`          |
| El vehículo antes de compactarlo        | `/stock/compactacion/vehiculos/:caso`                | `stock.compactar` o `stock.autorizar_compactacion`                                      |
| Mi trabajo de hoy                       | `/ordenes/trabajo`                                   | `ordenes.trabajar` o `ordenes.responder_consulta`                                       |
| Pedido de desarme / consulta            | `/ordenes/pedido`                                    | `ordenes.crear` u `ordenes.consultar`                                                   |
| Consultas al buscador y su hilo         | `/ordenes/consultas`, `/ordenes/consultas/:consulta` | `ordenes.consultar`, `ordenes.responder_consulta` u `ordenes.ver_todas`                 |
| Tablero de órdenes                      | `/ordenes`                                           | `ordenes.ver_propias` u `ordenes.ver_todas`                                             |
| Una orden sola                          | `/ordenes/ver/:orden`                                | los del tablero, los que trabajan o rechazan y los que autorizan (ver `ordenes/README`) |
| Pedidos a las grúas                     | `/ordenes/movimientos`                               | `ordenes.mover_vehiculo` u `ordenes.ver_todas`                                          |
| Los más desarmados                      | `/ordenes/mas-desarmados`                            | `ordenes.ver_todas` o `casos.logistica`                                                 |
| Logística completa                      | `/logistica`                                         | `casos.ver`, `casos.trasladar` o `casos.logistica`                                      |

Botones con permiso propio dentro de esas pantallas: marcar para compactar (`stock.compactar`), registrar el retiro (`predio.cambiar_ubicacion` o `stock.compactar`), mandar al desarme de interior (`casos.mandar_desarmar`); en Logística, las columnas de Órdenes se piden solo con `casos.logistica`, `casos.mandar_desarmar` u `ordenes.ver_todas`. Los de Órdenes y del depósito están en sus README.

## Diferencias abiertas (boceto / documento / backend)

1. **Compactación, boceto 45:** muestra el lugar liberado al marcar. Está mal: el lugar se libera cuando se llevan el vehículo; la pantalla sigue el documento y lo dice.
2. **Compactación, boceto 45:** factura del proveedor, cargar la constancia desde esa pantalla, la cuenta «del certificado» y el encabezado con siniestro y compañía: el servidor no los da en estas rutas. No se inventaron. La venta de la chatarra es de la Entrega 3.
3. Las palabras de los estados de la compactación, del remito y del faltante, las opciones de motivo del rechazo y los nombres de las solapas están escritos en el front: el servidor las tiene configurables pero no las manda en esas respuestas (o `GET etiquetas-estado` pide un permiso que quien usa la pantalla no tiene).
4. La autorización de una compactación no trae a qué vehículo corresponde (`datos` no se expone): desde Autorizaciones se llega a la solapa «Esperando autorización», no al vehículo.
5. «Compactar» desde el patio está en «Cambiar de lugar» y en «¿Dónde está?» del predio, no dentro del diálogo de un sector (evita un diálogo sobre otro).
6. No hay cómo deshacer «mandar al desarme de interior», ni una partición, ni una marca de compactación: el servidor no tiene esas rutas.
7. Logística: el pedido a las grúas no deja registrar que el vehículo llegó (se cierra solo al ubicarlo desde «Cambiar de lugar») ni cancelarlo.
8. Vehículo partido: el documento habla de ubicar la cabina «en el depósito»; el servidor acepta sector del predio o lugar del depósito para las dos partes, y así quedó.
9. Bocetos 51, 52, 53 y 54 (Órdenes): consulta por una pieza que no está en el stock, filtros con cantidades, totales, «Exportar a Excel», «buscador que la recibe», cliente y vehículo como listas: el servidor no da esos datos. Detalle en «Línea F — Diferencias».
10. Remito: el boceto muestra «Vendible» y quién va a recibir, y deja imprimirlo en preparación; el servidor manda el estado de conservación y el número recién al despachar.
11. Equivalentes en el mostrador: el servidor pide pieza, modelo y año exactos. La pantalla de equivalencias no tiene boceto.
12. Los más desarmados: el documento la ubica dentro del tablero; es pantalla propia (y resumen en Logística) porque sus permisos no son los del tablero.

## Pendiente

- [ ] Correr `e2e:real` y la puerta contra el backend real: los menús esperados por rol están actualizados pero **no se corrieron**; no hay escenarios de puerta para órdenes, equivalencias, vehículo partido, pedidos a las grúas, más desarmados, compactación ni logística completa.
- [ ] Confirmar con el backend publicado los campos `autorizacion_uuid` y `puede_resolver_ajuste` del control de faltantes.
- [ ] Decidir si el predio necesita cola sin conexión para «La hago» / «Lista» / «Rechazar», «Registrar un faltante» y las acciones de compactación (hoy todas piden señal).
- [ ] Quien tuviera solo `stock.registrar_faltante` no tiene por dónde llegar a la ficha de la pieza.
- [ ] Con la matriz inicial, Supervisión marca para compactar desde la lista y desde Logística, pero no ve «Cambiar de lugar» (no tiene `predio.cambiar_ubicacion`): la opción del patio le queda en «¿Dónde está?» del predio. Predio y Depósito ven «Compactación» solo para registrar el retiro.
