# Identidad

Ingreso, usuarios, roles, la matriz de permisos editable, registro de actividad, horarios de acceso. Es quien alimenta la sesión: tras leer el usuario autenticado llama a `useSessionActions().signIn(permisos)`.

- **Documento del sistema:** §5 (`C:\NexoSmart\Projects\avalautoparts\docs\sdr\sdr-final.md`). Pantallas: Anexo C · C.0, C.11.
- **Permisos:** strings `identidad.<accion>` que define el backend (ej. `identidad.ver`). Nunca nombres de rol.
- **Estado:** entrar, recuperar la contraseña, mi cuenta, menú de usuario, cambio de sucursal panel de permisos, usuarios, administradores de área, registro de actividad, autorizaciones de un superior, horarios de acceso e inicio de cada persona (Entrega 1).

## Estructura (crear al necesitarla)

```
identidad/
  pages/       una pantalla por tarea, cada una con carga / vacío / error / sin permiso
  components/  piezas visuales del módulo
  hooks/       use* con TanStack Query (queries y mutations)
  api/         llamadas con apiRequest + esquemas zod de la respuesta
  schemas/     esquemas zod de formularios (forma, no reglas de negocio)
  routes.tsx   rutas lazy del módulo, cada una envuelta en <RequirePermission>
```

## Reglas del módulo

- El backend decide credenciales, sucursal permitida, protegidos, roles fijos/de solo lectura y si un rol se puede borrar: el front muestra el mensaje del 422/403 tal cual.
- La grilla manda la columna completa solo de los roles que cambiaron. Las filas muestran `descripcion`, nunca la clave del permiso.
- El login es para el celular con guantes: controles de 64px; la última sucursal queda recordada en el equipo.
- `/usuarios` no lleva `<RequirePermission>`: también entra quien administra un área sin tener el casillero. El menú lo decide `administra_personas` del perfil y la pantalla, el 403 del servidor.
- Los roles de una persona se guardan al tocar el casillero (se manda la lista completa). Lo que no es `asignable`, `ajustable` o `editable` lo marca el servidor.
- En el celular, con una sucursal recordada, el login la muestra arriba con «Cambiar la sucursal» en lugar del campo (DH-21).
- Inicio: el servidor manda claves y `inicio/destinosDeInicio.ts` dice qué pantalla es cada una. Un módulo nuevo suma ahí la suya; una clave sin pantalla no se dibuja. Al entrar, cada uno abre en `abre` si existe.
- Autorizaciones: quién puede responder lo dice `puede_resolver`. Ningún módulo pide autorizaciones todavía.
- Horarios: un 409 con `confirmacion` (`ConfirmationRequiredError`) es una pregunta; se reenvía con `confirmado: true`. Si el horario termina con la sesión abierta, el 401 trae el motivo y la pantalla de entrar lo muestra.
