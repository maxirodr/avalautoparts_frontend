# Trámites

Las dos bajas, la planilla del ente, el stock de obleas por número, los reiterativos y la alarma de los 365 días.

- **Documento del sistema:** §6.3 (`C:\NexoSmart\Projects\avalautoparts\docs\sdr\sdr-final.md`). Pantallas: Anexo C · C.2.
- **Permisos:** `tramites.gestionar`, `tramites.importar`, `tramites.finalizar`, `tramites.obleas`, `tramites.catalogo`, `tramites.pedir_urgente`; `tramites.autorizar_excepcion` mira sin cambiar nada y `stock.pegar_oblea` abre las obleas para pegar. Las listas de «con uno alcanza» están en `permisosDeTramites.ts`. Nunca nombres de rol.
- **Estado:** Entrega 1 completa: bandeja, por definir, reiterativos, pedir urgente, ficha, lista de piezas, planilla del ente, anexo del ingeniero, obleas y catálogo.

## Estructura

```
tramites/
  bandeja/     bandeja con sus colas, listado del día, por definir, reiterativos, pedir urgente
  ficha/       el trámite: qué sigue, fechas, reiterativo, piezas, papeles, historia
  lista/       elegir las piezas recuperables
  planilla/    subir la planilla del ente, revisarla, corregir un renglón y cargarla
  anexo/       el anexo del ingeniero, para imprimir
  obleas/      stock, compras, llegadas, pérdidas, denuncias y obleas para pegar
  catalogo/    qué piezas se piden y desde cuándo
  components/  hooks/  api/   lo que comparten
```

## Reglas del módulo

- Lo que falta para dar un paso lo contesta el servidor: la pantalla muestra su mensaje, no repite la regla.
- Cuando el servidor pregunta antes de seguir (409), `PreguntaDelServidor` muestra su motivo y con el sí se repite con `confirmar: true`. Ningún reiterativo sale sin eso.
- Todo cuelga de `TRAMITES_KEY`: cualquier cambio refresca bandejas, ficha, planillas y obleas.
- La planilla de individualización se imprime tal como la emitió el ente: se abre su PDF, no se rehace.
- Una oblea no se reasigna ni se corrige: no hay botón para eso.
- Los papeles del trámite se suben con los documentos del vehículo (`casos.documentos`).
