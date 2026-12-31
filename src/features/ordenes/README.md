# Órdenes

Consultas al buscador, órdenes de desarme, prioridades, rechazos con motivo.

- **Documento del sistema:** §6.5 (`C:\NexoSmart\Projects\avalautoparts\docs\sdr\sdr-final.md`). Pantallas: Anexo C · C.5.
- **Permisos:** strings `ordenes.<accion>` que define el backend. Nunca nombres de rol.
- **Estado:** las cinco pantallas de la Entrega 2. Lo que falta está en `tasks/todo.md`, «Línea F (front)».

## Pantallas

| Ruta                                     | Pantalla                                           | La abre quien tiene                                                     |
| ---------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------- |
| `/ordenes/trabajo`                       | Mi trabajo de hoy (celular)                        | `ordenes.trabajar` o `ordenes.responder_consulta`                       |
| `/ordenes/pedido?caso=&pieza=&consulta=` | Pedir una orden de desarme / consultar al buscador | `ordenes.crear` o `ordenes.consultar`                                   |
| `/ordenes/consultas`                     | Consultas al buscador                              | `ordenes.consultar`, `ordenes.responder_consulta` o `ordenes.ver_todas` |
| `/ordenes/consultas/:consulta`           | El hilo de una consulta                            | los mismos                                                              |
| `/ordenes`                               | Tablero de órdenes                                 | `ordenes.ver_propias` o `ordenes.ver_todas`                             |

Adentro, cada botón sale con su permiso: «La hago» y «Lista» (`ordenes.trabajar`), «Rechazar» (`ordenes.rechazar`),
«Confirmar que la pieza está» (`stock.confirmar_pieza`), «Reasignar» (`ordenes.reasignar`), «Enviar la orden al predio»
(`ordenes.crear`), «Consultar al buscador» y «Dar por cerrada» (`ordenes.consultar`, y solo quien hizo la consulta).

## Estructura

```
ordenes/
  api/         llamadas y esquemas zod: comun, consultasApi, ordenesApi, pedidoApi
  consultas/   lista, hilo, responder con foto, cerrar, confirmar la pieza
  pedido/      el pedido de desarme y la consulta que sale de él
  trabajo/     «Mi trabajo de hoy» y el rechazo con motivo
  tablero/     el tablero y reasignar
  routes.tsx   rutas lazy, cada una con <RequirePermission>
  textos.ts    palabras de los estados, «hace cuánto», nombres de pieza y vehículo
```

## Reglas del módulo

- Una pantalla por tarea: el buscador y el desarmador usan la misma «Mi trabajo de hoy»; el vendedor y supervisión, el mismo tablero.
- Al pedido se llega desde la ficha de la pieza (`/stock/piezas/:pieza`) o desde una consulta respondida: siempre con el vehículo ya elegido.
- Decide el servidor: adónde va la orden, si la marca «cliente esperando» pasó el límite, si la pieza se puede pedir (`pedible` y su motivo), si el vehículo está bloqueado, si una orden está demorada y qué pasa con el stock al rechazar. La pantalla muestra su motivo tal cual.
- El límite de «cliente esperando» se muestra («N de M») y no frena: pasado, la orden sale como normal y la pantalla lo avisa.
- El rechazo nunca sale sin motivo; «otro» pide el comentario. La foto es opcional y se achica antes de subir.
- «Mi trabajo de hoy» y el hilo de una consulta se refrescan solos cada medio minuto.
- Las fotos viajan como formulario (`sumarFoto`); lo que nace en la pantalla lleva su `uuid` para que reintentar no duplique.
- Necesita señal: ninguna de estas acciones entra en la cola sin conexión.
