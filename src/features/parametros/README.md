# Parámetros

Los plazos, topes e importes que define la empresa y usa todo el sistema.

- **Permiso:** `parametros.editar`.
- **Pantalla:** `/parametros` (`ParametrosPage`), agrupada por parte del sistema.

## Reglas del módulo

- Lo que nadie cargó se ve «Sin definir», con lo que el sistema deja de hacer mientras tanto. Nunca se propone un número.
- El tipo de cada valor lo dice el servidor; `valorDelParametro.ts` lo lee y lo muestra. Los límites los valida el servidor.
- Las listas de palabras se muestran pero no se editan acá: guardan códigos que usa el sistema por dentro.
