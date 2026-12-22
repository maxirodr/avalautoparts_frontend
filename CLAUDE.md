# Aval Autopartes — Frontend

SPA interna de trazabilidad de un desarmadero. Se usa en computadora y en **celular, con guantes, a la intemperie y con señal despareja**. Backend: Laravel + Sanctum SPA en `avalautoparts_backend`, API bajo `/api/v1`.

## Stack

React 19 + Vite 8 + TypeScript 6 (strict) · React Router 8 · TanStack Query 5 · react-hook-form + zod 4 · Vitest + Testing Library + jsdom · Playwright.

- **Router: React Router 8 (modo data, `createBrowserRouter`)** — estable, con rutas `lazy` para dividir el bundle por módulo y `errorElement` por ruta; los datos van por TanStack Query, así que no necesitamos el tipado de loaders de TanStack Router.
- **TypeScript 6.0, no 7**: `typescript-eslint` todavía exige `<6.1`. **ESLint 9, no 10**: `eslint-plugin-jsx-a11y` todavía no declara soporte para ESLint 10. Subir cuando los plugins lo soporten.

## Cómo correr

```bash
cp .env.example .env.local   # opcional: los defaults sirven para desarrollo
npm ci
npm run dev                  # http://localhost:5173 — proxy de /api y /sanctum a http://localhost:8000
```

El proxy hace que la cookie de sesión de Sanctum sea del mismo origen. En el backend, `SANCTUM_STATEFUL_DOMAINS` tiene que incluir `localhost:5173`.

## Cómo verificar (todo en verde antes de un PR)

```bash
npm run typecheck   # tsc -b
npm run lint        # eslint, 0 warnings
npm run test        # vitest (unit + componentes)
npm run build
npm run e2e         # playwright: proyectos "escritorio" y "celular" (Pixel 7); levanta build + preview
npm run e2e:real    # e2e contra el backend real (base avalautoparts_e2e_<sufijo>): docs/e2e-real.md
```

Primera vez con Playwright: `npx playwright install chromium`.

## Estructura

```
src/
  app/            router, providers, guards y sesión
    permissions/  PermissionsContext, useCan, SessionProvider (signIn / signOut)
    guards/       RequirePermission
    routes/       inicio (placeholder), 404, error de ruta
  features/<modulo>/   casos, tramites, predio, stock, ordenes, ventas, facturacion, posventa,
                       libros, panel, casos08, identidad, avisos, importacion — cada uno con su README
  shared/
    api/          apiRequest (fetch + CSRF + sobre { data, message, errors } + errores tipados)
    forms/        useZodForm, applyValidationErrors (422 → campos), borradores automáticos
    ui/           Button y estados de pantalla (carga, vacío, error, sin permiso, sin sesión)
    tokens/       CSS variables (color, espaciado, tipografía, radios, táctil 48px)
    layout/       AppLayout
    table/        tabla base (pendiente)
```

Nombres del dominio: `C:\NexoSmart\Projects\avalautoparts_backend\docs\adr\ADR-001-glosario.md`. Sustantivo del cliente en español sin tildes (`CasoFicha`, `useCasoByRp`), lo técnico en inglés. Imports con alias `@/` y **directos al archivo** (sin barrels `index.ts`).

## Reglas (obligatorias)

1. **TypeScript strict, nunca `any`** — ni casts (`as`): `unknown` + zod o type guard. ESLint lo bloquea.
2. **Archivos de ~200 líneas máximo** (ESLint corta en 200 sin contar blancos ni comentarios). Si crece, extraer.
3. **Permisos como strings, nunca roles.** El front solo conoce permisos `modulo.accion` (`casos.ver`) que vienen del usuario autenticado. Prohibido escribir nombres de rol en el código: los roles los arma el cliente desde el panel. Pantalla: `<RequirePermission permission="casos.ver">`; detalle dentro de una pantalla: `useCan('casos.editar')`. El backend vuelve a chequear siempre.
4. **El front valida FORMA, el backend decide.** Los esquemas zod de formularios validan obligatorio, largo y formato con los mismos límites que el FormRequest. Nunca dupliques una regla de negocio (topes, plazos, estados permitidos, montos de seña, días de garantía): esa la devuelve el backend como 422 y se muestra con `applyValidationErrors`.
5. **Cada pantalla resuelve carga, vacío, error y sin permiso** con los componentes de `shared/ui/states`. El error muestra el mensaje real; nunca un `catch` genérico que se trague el mensaje.
6. **Una pantalla por tarea, no por puesto.** La misma pantalla sirve a varios roles; lo que ve cada uno lo define su permiso.
7. **Las cargas largas se guardan solas** (alta del caso, venta, consulta): hidratar con `loadDraft`, guardar con `useDraftAutosave`, `clearDraft` al enviar con éxito. Subir `version` cuando cambia la forma del formulario.
8. **Celular de verdad**: objetivos táctiles ≥ `var(--touch-target-min)` (48px), texto base ≥ 16px, nada que dependa de hover.
9. **Datos del servidor solo con TanStack Query** + `apiRequest` con esquema zod. Las mutaciones no se reintentan solas; la idempotencia es del backend.
10. **Nunca datos reales del cliente en fixtures ni tests** (dominios, CUIT, nombres, números de oblea reales): inventarlos.
11. **Nunca en texto visible para el cliente**: códigos internos (P-XX, D-XXX, RN-XX, ADR-XXX), "en negro" (se dice _con / sin documentación_ o _comprobante interno de respaldo_) ni "Ruta 3" (se dice _Ruta_).
12. **Sin librerías de UI pesadas** para un solo componente: se escribe el componente. Estilos con CSS + tokens, nunca valores sueltos.
13. Tests con nombres que digan la regla. Cada feature: al menos un test funcional y un E2E del camino feliz.
14. 🔴 **Módulo terminado = probado con los 12 usuarios** `@e2e.test`, uno por uno, en cada pantalla, botón y endpoint: lo permitido se hace de verdad y se verifica el resultado; lo prohibido no se ve en pantalla **y** el backend lo rechaza aunque se lo llame directo. `npm run puerta -- --modulo=<modulo>` (máximo 4 runners, bases `avalautoparts_e2e_*`) → `docs/qa/puertas/<modulo>.md` del backend. Lo esperado está en `docs/qa/puertas/esperado/<modulo>.json` del backend, sale de los documentos y no se cambia para que pase; "sin probar" no es verde. Regla completa: `docs/qa/plan-de-pruebas.md` §4.11 del backend.

## Sesión

`IdentidadSession` (features/identidad/session) pide `identidad/me` al abrir la app: con sesión llama a `signIn(permisos)` y expone el perfil con `usePerfil()`; sin sesión, `RequireSession` manda a `/entrar` (relativo al basename). Cualquier 401 (o 419 que persiste tras renovar el CSRF) dispara `notifySessionExpired()` y vuelve a entrar. Cerrar sesión sube primero los borradores locales del usuario (`uploadUserDrafts`) y los borra del equipo.

Borradores: siempre por usuario (`useDraftRef(tipo, clave)` → clave local `borrador:{user}:{tipo}:{clave}`); `useDraftAutosave` guarda local con debounce y sube al servidor cada 5 s con `version` (un 409 conserva lo local y devuelve `syncMessage`). Al confirmar la carga, `discardDraft`.

Sin señal (`shared/offline`, ADR-006): lo que se carga en el predio va a una cola en IndexedDB con uuid propio (`encolar`) y `useEmisor` (en la barra) lo manda en orden, solo con la sesión de quien lo cargó. Red caída o 5xx se reintenta; un 4xx queda «sin enviar» con el mensaje del servidor hasta que la persona lo corrija o lo descarte. Las lecturas del predio usan `traerConRespaldo`. El service worker guarda solo la app, nunca respuestas de la API.

E2E: en `e2e/` el backend se simula con `page.route` (`e2e/support/mockApi.ts`); no hace falta backend levantado. En `e2e-real/` no se simula nada: `npm run e2e:real` crea y siembra la base e2e del runner, levanta backend y front y corre contra el Laravel real (`docs/e2e-real.md`). Nunca `page.route` en `e2e-real/`.
