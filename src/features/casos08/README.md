# Casos 08

El circuito completo del Formulario 08: comprar, tener y revender el vehículo entero.

- **Documento del sistema:** §6.11 (`C:\NexoSmart\Projects\avalautoparts\docs\sdr\sdr-final.md`). Pantallas: Anexo C.
- **Permisos:** `casos08.gestionar` carga; `casos08.decidir_desarme` decide si vuelve a la baja; `casos.ver_costos` solo mira.

## Pantallas

- `/circuito-del-08` (`Casos08Page`): los 08 abiertos, con filtro por lo que falta hacer. El orden lo da el servidor: primero los que hay que transferir a nombre de Aval.
- `/circuito-del-08/:uuid` (`ExpedientePage`): el expediente por partes. Se llega también desde la ficha del caso.

## Reglas del módulo

- **Toda fecha lleva su comprobante:** las cargas no se guardan sin el archivo.
- Las cargas simples son datos (`componentes/cargas.ts`) y las dibuja `RegistrarDialog`; una nueva se suma ahí, sin otro formulario. Solo tienen componente propio los datos de entrada y el control de cuotas de la exención.
- Qué camino toma el vehículo, qué trámite impositivo corresponde, quién paga cada cuota y si la exención cierra lo decide el servidor.
- El plazo de la espera y desde cuánto avisa la exención son parámetros: sin cargar se ven «Sin definir», nunca con un número supuesto.
