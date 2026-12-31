# Importación

La herramienta de importación (§10, H-SIS-15): se sube el Excel y el sistema lo procesa predio por predio; lo que no entra derecho queda señalado para revisar, sin cortar la carga.

- **Documento del sistema:** §10 (`C:\NexoSmart\Projects\avalautoparts\docs\sdr\sdr-final.md`). Pantallas: Anexo C.
- **Permiso:** uno solo, `importacion.ejecutar` (de arranque lo tiene el Administrador del sistema; a otra persona se le suma por ajuste puntual). El módulo no tiene permiso de solo lectura.
- **Ruta:** `/importacion`, entrada «Importación» del menú.

## Pantallas (una solapa por tarea)

| Solapa               | Dirección                     | Qué hace                                                                                                           |
| -------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Subir planilla       | `/importacion`                | Tipo (de `GET importacion/tipos`), predio o depósito si la planilla es de un lugar, «Traer desde», hoja y archivo. |
| Vista previa         | `/importacion/corridas/:uuid` | Conteos, motivos en palabras, filas paginadas por estado, «Confirmar la importación» y el informe de errores.      |
| Registro de corridas | `/importacion/corridas`       | Todas las corridas; cada una abre su vista previa.                                                                 |
| Ventas para resolver | `/importacion/ventas`         | Lo vendido por el sistema viejo que no se descontó solo: elegir la pieza o «No es ninguna».                        |
| Día del cambio       | `/importacion/rp`             | Mayor RP cargado y desde qué número sigue el RP de los casos nuevos.                                               |

## Reglas del módulo

- **El backend decide.** El front valida solo la forma (obligatorio, formato, los límites de los FormRequest). Que el lugar sea obligatorio lo dice el tipo (`lugar`); el resto (columnas faltantes, RP ya usado, venta ya resuelta, pieza que no corresponde) llega como 422 y se muestra con su mensaje real.
- **Nada se carga al subir**: la subida deja la vista previa; solo «Confirmar la importación» carga, y pregunta antes porque no se vuelve atrás. Lo mismo descartar una venta y fijar el RP.
- **Motivos en palabras**: `textos.ts` traduce los códigos conocidos (y los que nombran una columna, `falta_*`, `invalido_*`…); el detalle de cada fila es el del servidor.
- Las salteadas no son errores: son filas más viejas que «Traer desde».
- Los tipos de planilla no están escritos en el front: salen de `GET importacion/tipos`. La «Planilla del buscador» (`planilla_buscador`) entró sin tocar la pantalla; no pide lugar ni fecha. Solo se sumaron sus avisos a `textos.ts` (`ya_revisada`, `piezas_sin_cargar`).
- No hay borrador automático: la subida es un formulario corto con un archivo.
