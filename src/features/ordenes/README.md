# Órdenes

Consultas al buscador, órdenes de desarme, prioridades, rechazos con motivo.

- **Documento del sistema:** §6.5 (`C:\NexoSmart\Projects\avalautoparts\docs\sdr\sdr-final.md`). Pantallas: Anexo C · C.5.
- **Permisos:** strings `ordenes.<accion>` que define el backend. Nunca nombres de rol.
- **Estado:** las ocho pantallas de la Entrega 2. Lo que falta está en `tasks/todo.md`, «Línea F (front)».

## Pantallas

| Ruta                                     | Pantalla                                           | La abre quien tiene                                                                                                                             |
| ---------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `/ordenes/trabajo`                       | Mi trabajo de hoy (celular)                        | `ordenes.trabajar` o `ordenes.responder_consulta`                                                                                               |
| `/ordenes/pedido?caso=&pieza=&consulta=` | Pedir una orden de desarme / consultar al buscador | `ordenes.crear` o `ordenes.consultar`                                                                                                           |
| `/ordenes/consultas`                     | Consultas al buscador                              | `ordenes.consultar`, `ordenes.responder_consulta` o `ordenes.ver_todas`                                                                         |
| `/ordenes/consultas/:consulta`           | El hilo de una consulta                            | los mismos                                                                                                                                      |
| `/ordenes`                               | Tablero de órdenes                                 | `ordenes.ver_propias` o `ordenes.ver_todas`                                                                                                     |
| `/ordenes/ver/:orden`                    | Una orden sola (a donde lleva una autorización)    | los del tablero, `ordenes.trabajar`, `ordenes.rechazar`, `ordenes.autorizar_prioridad`, `tramites.autorizar_excepcion` o `stock.aprobar_ajuste` |
| `/ordenes/movimientos`                   | Pedidos a las grúas                                | `ordenes.mover_vehiculo` o `ordenes.ver_todas`                                                                                                  |
| `/ordenes/mas-desarmados`                | Los más desarmados (solo lectura)                  | `ordenes.ver_todas` o `casos.logistica`                                                                                                         |

Adentro, cada botón sale con su permiso: «La hago» y «Lista» (`ordenes.trabajar`), «Rechazar» (`ordenes.rechazar`),
«Confirmar que la pieza está» (`stock.confirmar_pieza`), «Reasignar» (`ordenes.reasignar`), «Enviar la orden al predio»
(`ordenes.crear`), «Consultar al buscador» y «Dar por cerrada» (`ordenes.consultar`, y solo quien hizo la consulta),
«Lo tomo» (`ordenes.mover_vehiculo`). En el pedido, qué se ofrece lo dice el servidor (`puede.consultar`, `puede.pedir`).

## Estructura

```
ordenes/
  api/         llamadas y esquemas zod: comun, consultasApi, ordenesApi, pedidoApi, movimientosApi, desarmadosApi
  consultas/   lista, hilo, responder con foto, cerrar, confirmar la pieza
  pedido/      el pedido de desarme y la consulta que sale de él
  trabajo/     «Mi trabajo de hoy» y el rechazo con motivo
  tablero/     el tablero y reasignar
  orden/       una orden sola, con las autorizaciones que espera y su pedido a las grúas
  movimientos/ los pedidos a las grúas y «Lo tomo»
  desarmados/  la lista de los más desarmados
  routes.tsx   rutas lazy, cada una con <RequirePermission>
  logistica/   lo que Órdenes le suma a la pantalla de Logística (la pantalla vive en casos/traslados)
  textos.ts    el color de cada estado, «hace cuánto», nombres de pieza y vehículo, en qué parte está la pieza
```

## Reglas del módulo

- Una pantalla por tarea: el buscador y el desarmador usan la misma «Mi trabajo de hoy»; el vendedor y supervisión, el mismo tablero.
- Al pedido se llega desde la ficha de la pieza (`/stock/piezas/:pieza`) o desde una consulta respondida: siempre con el vehículo ya elegido.
- Decide el servidor: adónde va la orden, si la marca «cliente esperando» pasó el límite, si la pieza se puede pedir (`pedible` y su motivo), si el vehículo está bloqueado, si una orden está demorada y qué pasa con el stock al rechazar. La pantalla muestra su motivo tal cual.
- Las palabras de los estados y de los motivos son las del servidor (`estado_etiqueta`, `motivo_etiqueta`, `ajuste_etiqueta`); el front solo elige el color.
- El límite de «cliente esperando» se muestra («N de M») y no frena: pasado, la orden sale como normal. Qué autorización quedó pedida lo dice el servidor (`autorizaciones_pendientes`), y de ahí sale el enlace al pedido de autorización; desde la autorización se vuelve a la orden (`sujeto`).
- Si ya hay una pieza igual o equivalente en el depósito (`stock_existente`), el pedido lo muestra con qué hay y dónde, y el vendedor decide «Seguir igual» (`seguir_igual`). Avisa, no frena; el 422 `stock_existente` se trata como ese mismo aviso.
- La orden que espera el vehículo muestra su pedido a las grúas (`movimiento`): estado y responsable. En la lista, «Lo tomo» se ofrece solo si el servidor dice `se_puede_tomar`.
- La lista de los más desarmados no tiene acciones: qué se hace con esos vehículos se decide en otra pantalla.
- El rechazo nunca sale sin motivo; «otro» pide el comentario. La foto es opcional y se achica antes de subir.
- «Mi trabajo de hoy» y el hilo de una consulta se refrescan solos cada medio minuto.
- Las fotos viajan como formulario (`sumarFoto`); lo que nace en la pantalla lleva su `uuid` para que reintentar no duplique.
- Necesita señal: ninguna de estas acciones entra en la cola sin conexión.
- **Vehículo partido:** el pedido, el tablero, «Mi trabajo de hoy», la orden sola y los pedidos a las grúas dicen en qué parte está la pieza (`parte`, «En el chasis» / «En la cabina») con el lugar de esa parte. Lo manda el servidor; el front no lo deduce.
- **Vehículo marcado para compactar:** el pedido lo rechaza el servidor (`vehiculo_para_compactar`) y su motivo se muestra como cualquier otro bloqueo.
- **Logística** (`logistica/`): `GET ordenes/logistica/vehiculos?casos[]=` da, por vehículo, cuánto le queda por desarmar y sus pedidos a las grúas (`casos.logistica`, `casos.mandar_desarmar` u `ordenes.ver_todas`); «Mandar al desarme de interior» es `POST ordenes/logistica/vehiculos/{caso}/desarme-interior` (`casos.mandar_desarmar`) y se ofrece solo si el servidor dice `se_puede_mandar_a_desarmar`.
