# Stock

Piezas con y sin documentación, depósitos y estanterías, remitos internos, faltantes, compactación, el vehículo partido.

- **Documento del sistema:** §6.4 (`C:\NexoSmart\Projects\avalautoparts\docs\sdr\sdr-final.md`). Pantallas: Anexo C · C.4.
- **Permisos:** strings `stock.<accion>` que define el backend (ej. `stock.ver`). Nunca nombres de rol.
- **Estado:** consulta del mostrador, ficha de la pieza, confirmación de las piezas sugeridas y estanterías (Entrega 1); el depósito con el alta de pieza, el movimiento entre sucursales el control de faltantes, las equivalencias, el vehículo partido y la compactación (Entrega 2). El estado de la entrega está en `tasks/todo.md`, «Entrega 2 — estado del front».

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

## El depósito (`deposito/`, `/stock/deposito`)

Una sola pantalla para el celular y la computadora, con tres partes:

- **Sueltas**: las piezas de distintos vehículos que bajaron del predio; se marcan y se reciben juntas.
- **Lote de un vehículo**: se busca por RP y se recibe de una vez lo que falta.
- **Por ubicar**: lo recibido que espera estantería. Cada pieza se abre en «Recibir y etiquetar»: la oblea que le corresponde, su lugar, su estado, la observación y hasta tres fotos.

| Qué hace                         | Ruta del servidor                                                                                       | Permiso                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Ver las tres listas              | `GET stock/deposito/sueltas`, `GET stock/deposito/lote?rp=`, `GET stock/deposito/{deposito}/por-ubicar` | `stock.deposito`, `stock.pegar_oblea` o `stock.consultar_todo` |
| Recibir                          | `POST stock/deposito/{deposito}/recepciones`                                                            | `stock.deposito`                                               |
| Pegar la oblea                   | `POST stock/piezas/{pieza}/oblea`                                                                       | `stock.pegar_oblea`                                            |
| Oblea perdida · pieza equivocada | `POST stock/piezas/{pieza}/oblea/perdida` · `…/oblea/correccion`                                        | `stock.pegar_oblea`                                            |
| Ubicar                           | `POST stock/piezas/{pieza}/ubicacion`                                                                   | `stock.deposito`                                               |

- La pantalla lleva `<RequirePermission>` con los tres permisos que la abren; adentro, `useCan` decide qué se puede tocar. Quien solo mira no ve casilleros ni botones; quien solo pega obleas ve «Por ubicar» y no elige estantería.
- El depósito de trabajo es el de la sesión si guarda autopartes; si no, se pregunta (`useDepositoDeTrabajo`). Quien solo pega obleas no puede leer `stock/depositos` (403): trabaja en el de su sesión.
- **La oblea la decide el servidor.** Se manda lo leído o tipeado con un uuid por intento; si no es la de esa pieza, el motivo que contesta se muestra al lado del campo y la pieza no se ubica. El front no compara números.
- Si la oblea se pegó y la ubicación se rechazó, al reintentar no se vuelve a pegar.
- La capacidad de la estantería informa («0 libres») y no impide elegirla.
- Oblea perdida y corrección piden motivo (`MotivoDialog`); el aviso que queda es el del servidor. No hay nada para pasar una oblea a otra pieza.
- **Dar de alta una pieza** (`AltaDePiezaDialog`, botón de la pantalla, solo con `stock.deposito`): el vehículo se busca por RP (`GET stock/deposito/alta/opciones?rp=`), la pieza sale del catálogo de ese vehículo, el estado es obligatorio y la estantería opcional (`POST stock/deposito/{deposito}/piezas`); las fotos, hasta tres, se suman después sobre la pieza creada. Si lleva documentación lo dice el servidor en las opciones; sin oblea se identifica por el RP. Lo que ya hay en el stock se avisa en la lista y lo decide el servidor.
- `donde` viene siempre en palabras («Ruta · Estante 7», el nombre del lugar o «En el vehículo»).
- Pruebas: `deposito/*.test.ts(x)`, `e2e/deposito.spec.ts` y `e2e/deposito-alta.spec.ts` (la API simulada está en `e2e/support/depositoSimulado.ts` y `altaSimulada.ts`, con los mensajes reales del servidor).

## Movimiento entre sucursales (`movimientos/`, `/stock/movimientos`)

Tres pantallas: la lista de remitos internos, armar uno (`/stock/movimientos/nuevo`) y cada remito (`/stock/movimientos/:remito`).

| Qué hace                                    | Ruta del servidor                                                                                        | Permiso                                                            |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Ver la lista y un remito, imprimirlo        | `GET stock/remitos`, `GET stock/remitos/opciones`, `GET stock/remitos/{remito}`                          | `stock.mover`, `stock.recibir_movimiento` o `stock.consultar_todo` |
| Armar, cambiar piezas, descartar, despachar | `GET stock/remitos/piezas-para-mover`, `POST stock/remitos`, `PUT …/piezas`, `DELETE`, `POST …/despacho` | `stock.mover`                                                      |
| Confirmar la recepción en destino           | `POST stock/remitos/{remito}/recepcion`                                                                  | `stock.recibir_movimiento`                                         |

- La lista empieza por el lugar de la sesión: lo que sale, para quien mueve; lo que llega, para quien solo recibe; todo, para quien solo mira. El servidor filtra con `ubicacion` + `direccion`; sin lugar elegido no manda filtro.
- El remito **en preparación** no tiene número: lo toma al despacharlo. Mientras tanto se le cambian las piezas (se manda la lista entera) o se descarta. Despachar y descartar preguntan antes.
- Lo marcado para mandar sigue a la vista aunque se busque otro RP (`ElegirPiezas`): un remito lleva piezas de varios vehículos.
- La recepción se confirma **entera de una vez**, con cada pieza dicha (llegó / no llegó con su motivo). Lo que se va marcando se guarda solo en el equipo (`useDraftAutosave`, borrador `recepcion_de_remito` por remito) y se borra al confirmar. La que no llegó entra sola al control de faltantes: eso lo hace el servidor.
- Se imprime desde que tiene número (`HojaDelRemito`, con lugar para las dos firmas).
- Las palabras de cada estado están en `remito.ts`; el servidor manda el valor (`armado`, `despachado`, `recibido`, `con_diferencias`) y la etiqueta del número.
- Pruebas: `movimientos/*.test.tsx` y `e2e/movimientos.spec.ts` (`e2e/support/remitosSimulados.ts`).

## Control de faltantes (`faltantes/`, `/stock/faltantes`)

| Qué hace                               | Ruta del servidor                                        | Permiso                                            |
| -------------------------------------- | -------------------------------------------------------- | -------------------------------------------------- |
| Ver el resumen y las diferencias       | `GET stock/faltantes/resumen`, `GET stock/faltantes`     | `stock.resolver_faltante` o `stock.consultar_todo` |
| Resolver una diferencia                | `POST stock/faltantes/{faltante}/resolucion`             | `stock.resolver_faltante`                          |
| Registrar un faltante (desde la ficha) | `POST stock/faltantes` (formulario con la foto opcional) | `stock.registrar_faltante`                         |

- Resolver es una de tres: corregir la ubicación (pide la estantería, de `GET stock/depositos`), dar de baja del stock o «apareció». La nota es opcional.
- La diferencia que nace del rechazo de una orden figura «Esperando aprobación» y acá **no** se resuelve: aprobarla o rechazarla es de Órdenes.
- «Registrar un faltante» está en la ficha de la pieza (`RegistrarFaltante`), pensado para el celular: motivo obligatorio y foto opcional. No mueve la pieza. Quien registra no ve el control.
- Los días del resumen los manda el servidor (`dias`): son un parámetro del cliente.
- Pruebas: `faltantes/*.test.tsx` y `e2e/faltantes.spec.ts` (`e2e/support/faltantesSimulados.ts`).

## Códigos de equivalencia (`equivalencias/`, `/stock/equivalencias`)

| Qué hace                                  | Ruta del servidor                                             | Permiso                                                           |
| ----------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------- |
| Ver y buscar los códigos                  | `GET stock/equivalencias`, `GET stock/equivalencias/opciones` | `stock.consultar`, `stock.consultar_todo` o `stock.equivalencias` |
| Agregar, editar y eliminar                | `POST` / `PUT` / `DELETE stock/equivalencias[/{uuid}]`        | `stock.equivalencias`                                             |
| Equivalentes de otros modelos (mostrador) | `GET stock/mostrador/equivalentes`                            | `stock.consultar`                                                 |

- Un código junta la pieza del catálogo con los modelos y el rango de años a los que les sirve. Al editar se manda la lista entera de modelos.
- Quien solo consulta ve la misma pantalla sin «Agregar», «Editar» ni «Eliminar».
- El front valida la forma (código hasta 20, años de cuatro números); código repetido, rango invertido o modelo repetido los rechaza el servidor y su motivo queda en el campo.
- En el mostrador, las equivalentes se piden solo cuando la búsqueda tiene pieza, modelo y año: es una consulta más por búsqueda. Sin alguno de los tres, se dice qué falta.
- Pruebas: `equivalencias/*.test.tsx`, `pages/MostradorPage.test.tsx` y `e2e/equivalencias.spec.ts`.

## Vehículo partido (`partido/`, `/stock/vehiculos/:caso`)

| Qué hace                            | Ruta del servidor                               | Permiso                                                      |
| ----------------------------------- | ----------------------------------------------- | ------------------------------------------------------------ |
| Ver las piezas en sus tres grupos   | `GET stock/vehiculos/{caso}/piezas`             | `stock.consultar`, `stock.deposito` o `stock.consultar_todo` |
| Ver las partes guardadas (depósito) | `GET stock/estructuras`                         | `stock.deposito` o `stock.consultar_todo`                    |
| Partir el vehículo                  | `POST stock/vehiculos/{caso}/particion`         | `stock.deposito`                                             |
| Ubicar una parte                    | `POST stock/estructuras/{estructura}/ubicacion` | `stock.deposito`                                             |
| Cambiar una pieza de grupo          | `PUT stock/piezas/{pieza}/grupo`                | `stock.deposito`                                             |

- Se llega desde el lote del vehículo (Depósito → «Lote de un vehículo»), desde la ficha de una pieza y desde la solapa «Vehículos partidos» del depósito, que muestra una entrada por parte guardada.
- Al partir se tildan las piezas puestas que quedan en la cabina; el resto queda en el chasis. La cabina se ofrece solo si el servidor dice `lleva_cabina`.
- Cada parte se ubica en un sector del predio (`GET predio/lugares-libres`) o en un lugar del depósito (`GET stock/depositos`). Quien no ve el predio la guarda igual en el depósito.
- La ficha y el mostrador muestran el grupo («En el chasis», «En la cabina») y tratan `donde: "estructura"` como pieza que sigue en el vehículo: se puede consultar y pedir su desarme.
- En el predio, la lista de vehículos de un sector trae una entrada por parte (`parte`).
- Compactar una parte o venderla como corte **no** está en esta pantalla.
- Pruebas: `partido/*.test.tsx`, `deposito/DepositoPage.test.tsx` y `e2e/vehiculo-partido.spec.ts` (`e2e/support/partidoSimulado.ts`).

## Compactación (`compactacion/`, `/stock/compactacion`)

Marca un vehículo (o una de sus partes, si está partido) listo para compactar y registra el día en que se lo llevan.

| Qué hace                                             | Ruta del servidor                                                                  | Permiso                                                                        |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Abrir la pantalla                                    | —                                                                                  | `stock.compactar`, `stock.autorizar_compactacion` o `predio.cambiar_ubicacion` |
| Ver los candidatos y el vehículo antes de compactar  | `GET stock/compactaciones/candidatos`, `GET stock/compactaciones/vehiculos/{caso}` | `stock.compactar` o `stock.autorizar_compactacion`                             |
| Marcarlo listo para compactar                        | `POST stock/compactaciones/vehiculos/{caso}`                                       | `stock.compactar`                                                              |
| Ver los marcados, los que esperan y los ya retirados | `GET stock/compactaciones?estado=`                                                 | cualquiera de los tres                                                         |
| Registrar que se lo llevaron                         | `POST stock/compactaciones/{uuid}/retiro`                                          | `predio.cambiar_ubicacion` o `stock.compactar`                                 |

- Se llega por tres lados con el mismo diálogo (`CompactarDialog`): la lista de candidatos (`desde: lista`), el patio (`CompactarDesdeElPatio` en «Cambiar de lugar» y en «¿Dónde está?» del predio, `desde: patio`) y la pantalla de logística (`desde: logistica`). Desde el patio y desde logística pide «¿está seguro?» y el motivo.
- **El lugar se libera cuando se lo llevan, no cuando se marca.** La pantalla lo dice en cada marcado («Sigue ocupando su lugar…»). El boceto muestra lo contrario: vale el documento.
- Si se puede compactar, qué le falta y si pide autorización lo dice el servidor (`controles`); el front solo lo muestra. El rechazo llega con su motivo y se muestra tal cual.
- Lo que espera autorización se resuelve en Autorizaciones; de ahí se vuelve a la solapa «Esperando autorización».
- La venta de la chatarra es de la Entrega 3: no hay nada de eso acá.
