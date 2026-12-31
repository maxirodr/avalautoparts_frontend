# Casos

Alta del vehículo, RP, ficha, documentos, traslados, bateas, pagos y gastos del vehículo.

- **Documento del sistema:** §6.1 (`C:\NexoSmart\Projects\avalautoparts\docs\sdr\sdr-final.md`). Pantallas: Anexo C · C.1.
- **Permisos:** strings `casos.<accion>` que define el backend (ej. `casos.ver`). Nunca nombres de rol.
- **Estado:** bandeja, alta (con borrador), completar el que está por identificar, corregir, ficha, documentos y fotos con su encuadre 3×2; compañías con sus tramitadores y a quién le llega cada aviso, movimientos, caso complicado y anulación con autorización; traslados por tramos, bateas, transportes y la pantalla de Logística; costo, gastos, facturas y órdenes de pago; las tres impresiones. El circuito del 08 vive en `features/casos08`.

## Estructura

```
casos/
  api/          llamadas con apiRequest + esquemas zod de la respuesta
  bandeja/      la lista con sus filtros (los filtros viven en la dirección)
  alta/         el formulario del caso: alta, completar y corregir usan el mismo
  ficha/        el armazón con sus solapas y lo de cada una
  companias/    compañías, tramitadores y la grilla de avisos de cada una
  traslados/    las órdenes de traslado del caso y la pantalla de Logística
  pagos/        la plata del vehículo, las facturas y las órdenes de pago
  impresiones/  las hojas: orden de traslado, contenido del remito y carátula del legajo
  componentes/  lo que comparten las pantallas de Casos
  routes.tsx    rutas lazy, cada una con <RequirePermission>
```

## Reglas del módulo

- **El RP lo pone el servidor.** El que se ve en el alta es el que tocaría ahora; el que vale es el de la respuesta.
- **El alta se guarda sola** (en la computadora y en el servidor, `borradores/alta_caso/{clave}`). Las fotos no entran en el borrador: se suben al dar de alta, de a una; si alguna falla el caso ya quedó y se dice cuál.
- **Completar y corregir** mandan el mismo formulario; el servidor decide qué se puede cambiar en cada estado.
- **La posición del vehículo no se carga en el alta**: sale de los traslados y de la recepción.
- **Piezas esperadas**: solo se ofrecen las que administración activó en el catálogo para ese tipo de vehículo.
- **Pago y factura** solo los ve quien tiene `casos.ver_costos`: el servidor no manda esos datos al resto.
- **Casos se abre con tres permisos distintos** (`permisosDeCasos.ts`): además de `casos.ver`, lo abre quien puede marcar o levantar un caso complicado, porque tiene que verlo para decidir. Es la misma regla del servidor.
- **Anular** no anula: deja un pedido que resuelve otra persona en Autorizaciones.
- **Logística no necesita ver los casos**: la pantalla se abre con `casos.ver`, `casos.trasladar` o `casos.logistica`, y solo los dos últimos mueven vehículos. Quien los mueve ve y carga el costo del viaje.
- **La pantalla de Logística se arma con varias llamadas** (`traslados/VehiculosTab`): los vehículos y los lugares libres son de Casos; cuánto le queda por desarmar a cada uno, sus pedidos a las grúas y los más desarmados son de Órdenes; la compactación es de Stock. Si falla una de las secundarias, la lista sigue a la vista y un aviso dice qué no se pudo cargar, con «Reintentar». Quien no tiene permiso sobre las órdenes no las pide.
- **Decidir sobre un vehículo desde Logística**: «Mandar al desarme de interior» sale con `casos.mandar_desarmar` y «Mandar a compactar» con `stock.compactar`; si se puede, lo decide el servidor.
- **Corregir el tipo de un vehículo ya partido** lo rechaza el servidor (`vehiculo_partido`): el motivo se muestra en el formulario y no se sale de la pantalla.
- **Los lugares son las ubicaciones del predio** (por uuid); no se escriben a mano. Las fechas de salida y llegada se mandan con la hora de Argentina.
- **Pagos**: el estado de pago, el total invertido y los pesos de un costo en dólares los calcula el servidor. La orden de pago nace con su identificador al abrir la ventana: confirmar dos veces no paga dos veces.
- **Las impresiones** usan `shared/print`: la hoja existe solo mientras se imprime. El contenido del remito es para pasarlo al talonario legal; no es un remito.
- **Datos de los tests:** `casosDePrueba.ts`, todos inventados.
