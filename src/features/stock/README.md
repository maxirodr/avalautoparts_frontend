# Stock

Piezas con y sin documentación, depósitos y estanterías, remitos internos, faltantes, compactación, el vehículo partido.

- **Documento del sistema:** §6.4 (`C:\NexoSmart\Projects\avalautoparts\docs\sdr\sdr-final.md`). Pantallas: Anexo C · C.4.
- **Permisos:** strings `stock.<accion>` que define el backend (ej. `stock.ver`). Nunca nombres de rol.
- **Estado:** consulta del mostrador, ficha de la pieza, confirmación de las piezas sugeridas y estanterías (Entrega 1); el depósito: recibir, pegar la oblea y ubicar (Entrega 2). Lo que falta de la Entrega 2 está en `tasks/todo.md`, «Línea G (front)».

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
- **Dar de alta una pieza** (`AltaDePiezaDialog`, `BuscarVehiculoDeAlta`, `altaForm`) está escrito y sin botón: espera `GET stock/deposito/alta/opciones?rp=` y `POST stock/deposito/{deposito}/piezas`. Cuando existan: revisar los esquemas contra la respuesta real, volver a poner el botón en `DepositoPage` y sumarle tests.
- Pruebas: `deposito/*.test.ts(x)` y `e2e/deposito.spec.ts` (la API simulada está en `e2e/support/depositoSimulado.ts`, con los mensajes reales del servidor).
