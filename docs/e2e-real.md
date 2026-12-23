# E2E contra el backend real (`npm run e2e:real`)

Los e2e de `e2e/` simulan la API con `page.route`. Los de `e2e-real/` **no simulan nada**: manejan el front contra el backend Laravel de verdad, con su base, su sesión de Sanctum (cookie + CSRF) y sus mensajes. Es la base del protocolo de roles en paralelo del plan de pruebas (backend: `docs/qa/plan-de-pruebas.md` §4 y §5).

```bash
npm run e2e:real                       # runner "a", base avalautoparts_e2e_a, front bajo /aval/
npm run e2e:real -- --headed           # lo que va después de -- se le pasa a Playwright
npm run e2e:real -- e2e-real/ven/       # los de un rol
```

Requisitos: el backend clonado al lado (`../avalautoparts_backend`, con `composer install` hecho), `php` en el PATH y MySQL de Laragon en `127.0.0.1:3306` (root sin contraseña). No hace falta el cliente `mysql`. No hace falta tocar el `.env` del backend.

## Qué hace (`scripts/e2e-real/main.ts`)

1. **Base del runner**: `CREATE DATABASE IF NOT EXISTS avalautoparts_e2e_<sufijo>` por PDO. Nunca `DROP DATABASE`, nunca otra base.
2. **Candado**: arranca Laravel con el entorno del runner y verifica que la conexión apunte a `avalautoparts_e2e_<sufijo>`, que `APP_ENV` no sea `production`, que la config no esté cacheada y que `storage_path()` sea la carpeta del runner. Si algo no coincide, **corta antes de migrar**.
3. `php artisan migrate:fresh --force --seed --seeder=Database\Seeders\E2eBaseSeeder` sobre esa base (catálogo, matriz inicial y los 12 usuarios `<rol>@e2e.test`).
4. **Backend**: `php -d variables_order=EGPCS -S 127.0.0.1:<puerto>` con el router de `artisan serve`, desde `public/`.
5. **Front**: `vite build --base <base>` a `.e2e-real/<sufijo>/dist` y `vite preview` en `<sufijo>.e2e.localhost:<puerto>`, con el proxy de `/api` y `/sanctum` al backend del runner (mismo origen: sin CORS, cookie de sesión del host del front).
6. Corre `playwright test --config playwright.real.config.ts` (carpeta `e2e-real/`, en serie).
7. **Siempre baja** backend y front (también con error o Ctrl+C). La base queda: la próxima corrida la recrea con `migrate:fresh`.

Todo lo del runner queda en `.e2e-real/<sufijo>/` (gitignored): `dist/`, `storage/` de Laravel (logs, cache, archivos), `logs/backend.log`, `logs/frontend.log` y `test-results/` (trace y captura de lo que falla).

## Cómo se aísla el backend sin tocar su `.env`

Laravel carga el `.env` como **inmutable**: una variable que ya viene en el entorno del proceso gana. El script le pasa al proceso PHP `APP_ENV=e2e`, `APP_DEBUG=false`, `DB_DATABASE`, `SESSION_DRIVER=database`, `SESSION_COOKIE=aval_e2e_<sufijo>_session`, `SANCTUM_STATEFUL_DOMAINS=<host>:<puerto>`, `CORS_ALLOWED_ORIGINS`, `FRONTEND_URL`/`APP_URL`, `CACHE_STORE=database` y `CACHE_LIMITER=database` (el limitador de intentos vive en la base del runner y se limpia con ella), `QUEUE_CONNECTION=sync`, `MAIL_MAILER=log`, `LARAVEL_STORAGE_PATH` y `E2E_PASSWORD`.

`npm run e2e:real` (y la fase de historias de la puerta, que lo usa) le pasa además `API_RATE_LIMIT_PER_MINUTE=600`, salvo que ya venga en el entorno, y lo escribe en el log de la corrida. Con el valor del backend (120 por usuario por minuto) varias historias seguidas de Sistema llegaban al límite y la pantalla mostraba «Demasiados intentos», aunque no fuera eso lo que se probaba. El tope sigue siendo finito, y el 429 del limitador lo prueba el backend (`tests/Feature/Http/ApiErrorFormatTest.php`). Las llamadas directas de la puerta no pasan por acá: usan sus propios límites (`SIN_LIMITES` en `scripts/puerta/reparto.ts`).

Verificado con Laravel 13 / PHP 8.3 (Laragon, Windows):

- **Nunca `config:cache`**: congela un `.env` y las variables del proceso dejan de pisarlo. El candado del paso 2 lo detecta.
- **`LARAVEL_STORAGE_PATH`** Laravel solo lo lee de `$_ENV`/`$_SERVER`. En la CLI está en `$_SERVER`, pero **el servidor embebido (`php -S`) no pone las variables del entorno en ninguno de los dos** con el `variables_order=GPCS` de Laragon (solo en `getenv()`). Por eso el backend se sirve con `php -d variables_order=EGPCS -S …` y no con `artisan serve`, que no deja pasarle `-d` a su proceso hijo (y sin `--no-reload` además le saca las variables que no están en su lista de paso). El resto de la config (`DB_DATABASE`, sesión, Sanctum) sí funciona por `getenv()`.
- `.env.<APP_ENV>`: con `APP_ENV=e2e`, si existiera `.env.e2e` Laravel lo cargaría en lugar de `.env`; hoy no existe y no hace falta (las variables del proceso ganan igual).
- `php -S` en Windows atiende de a una request (`PHP_CLI_SERVER_WORKERS` no funciona en Windows): por eso los tests de un runner van en serie y el paralelo es **entre runners**.

## Variables

| Variable                                                              | Default                               | Para qué                                                                                                                                                                                                                                                            |
| --------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `E2E_SUFFIX`                                                          | `a`                                   | Sufijo del runner (`[a-z0-9]{1,16}`): base `avalautoparts_e2e_<sufijo>`, host `<sufijo>.e2e.localhost`, carpeta `.e2e-real/<sufijo>`, cookie y prefijo de cache.                                                                                                    |
| `E2E_PASSWORD`                                                        | una al azar por corrida               | Contraseña de los usuarios `<rol>@e2e.test`. Sin valor se genera una nueva en cada corrida (no hay contraseñas fijas en el repo, y si el backend apuntara a otra base el login falla en vez de dar verde). Pasala fija solo para entrar a mano a una corrida local. |
| `E2E_BACKEND_PORT` / `E2E_FRONT_PORT`                                 | uno libre                             | Puertos del backend y del front.                                                                                                                                                                                                                                    |
| `E2E_BASE_PATH`                                                       | `/aval/`                              | Base path del build (staging sirve bajo una subcarpeta). `/` para la raíz. En Git Bash: `MSYS_NO_PATHCONV=1`, si no convierte `/` en una ruta de Windows.                                                                                                           |
| `E2E_FRONT_HOST`                                                      | `<sufijo>.e2e.localhost`              | Host del front. Chromium resuelve `*.localhost` solo; el host propio hace que la cookie de un runner nunca viaje a otro.                                                                                                                                            |
| `E2E_BACKEND_DIR`                                                     | `../avalautoparts_backend`            | Dónde está el backend.                                                                                                                                                                                                                                              |
| `E2E_IMAGICK_DIR`                                                     | vacío                                 | Carpeta con `php_imagick.dll` y sus DLL. El backend procesa las fotos con Imagick, que Laragon no trae: con esta variable la carga y se corren las pruebas que suben fotos; **sin ella esas pruebas no se corren** (el runner lo avisa al arrancar).                |
| `E2E_DB_HOST` / `E2E_DB_PORT` / `E2E_DB_USERNAME` / `E2E_DB_PASSWORD` | `127.0.0.1` / `3306` / `root` / vacío | MySQL.                                                                                                                                                                                                                                                              |

## Varios runners en paralelo (uno por rol)

Cada runner es una instancia completa: su base, su backend, su front, su storage, su cookie. Se lanzan a la vez con sufijos distintos (los puertos libres se eligen solos, o se fijan con la tabla del plan §4.2):

```bash
# Git Bash
E2E_SUFFIX=ven E2E_BACKEND_PORT=8104 E2E_FRONT_PORT=5204 npm run e2e:real &
E2E_SUFFIX=sis E2E_BACKEND_PORT=8108 E2E_FRONT_PORT=5208 npm run e2e:real &
wait
```

```powershell
# PowerShell
Start-Job { $env:E2E_SUFFIX='ven'; Set-Location $using:PWD; npm run e2e:real }
Start-Job { $env:E2E_SUFFIX='sis'; Set-Location $using:PWD; npm run e2e:real }
Get-Job | Wait-Job | Receive-Job
```

Dos corridas con el **mismo** sufijo a la vez se pisan la base: un sufijo, un runner.

## La puerta de roles (`npm run e2e:puerta`)

Corre los ocho roles, cada uno con su usuario y **solo sus specs** (`e2e-real/<rol>/`), en su propio runner (sufijo = rol, base `avalautoparts_e2e_<rol>`), y al final informa el resultado de cada uno.

```bash
npm run e2e:puerta                 # todos los roles
npm run e2e:puerta -- ven sis      # algunos
E2E_MAX_PARALELO=2 npm run e2e:puerta
```

- Hasta **4 runners a la vez** (`E2E_MAX_PARALELO` acepta de 1 a 4: la máquina es compartida).
- Sale con error si un rol falla, si **no corrió ningún test**, si alguno quedó salteado o si no llegó a levantar.
- La salida completa de cada rol queda en `.e2e-real/<rol>/salida.log` y las cuentas en `informe.json`.
- Si el backend principal está a medio editar, apuntá `E2E_BACKEND_DIR` a un worktree suyo (`git worktree add --detach` de `origin/main`, con su propio `vendor` y su `.env`).

## Qué cubre hoy

| Carpeta        | Qué prueba con el usuario de ese rol                                                                                                                                                                                                                                                                                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Los ocho roles | Entra en su sucursal, ve exactamente su menú, abre donde le toca y su inicio muestra solo accesos con pantalla, abre su bandeja y la de autorizaciones, activa sus avisos por correo y al salir la sesión queda cerrada. Lo que no le toca dice «sin permiso» yendo por la dirección.                                                                                                                                    |
| `adm`          | Alta de un caso con compañía y tramitador, el RP que asigna el sistema, un borrador que se retoma, completar un vehículo que llegó sin caso, corregir un dato, subir un documento y abrirlo; con Imagick, subir una foto y volver a encuadrarla.                                                                                                                                                                         |
| `ven`          | Contraseña equivocada. La campana, marcar uno y todos como leídos. Contestar si una pieza está, abrir su ficha y volver a la búsqueda. Pedir urgente un RP que no existe.                                                                                                                                                                                                                                                |
| `pre`          | Recibir con diferencias, fotos y comentario; el 08 sin piezas; el que no estaba cargado; recibir sin señal y que salga una sola vez al volver.                                                                                                                                                                                                                                                                           |
| `bus`          | Buscar una pieza por el RP. Confirmar en una tanda, con foto, y ver el cambio en el stock.                                                                                                                                                                                                                                                                                                                               |
| `fac`          | No entra en una sucursal que no es suya.                                                                                                                                                                                                                                                                                                                                                                                 |
| `log`          | Cambiar un vehículo de lugar; el que no llegó no se mueve; ver los depósitos sin cambiarlos.                                                                                                                                                                                                                                                                                                                             |
| `adm`          | Las recepciones del día. Obleas: comprar, cargar la serie que llegó, registrar una rota y adjuntar la denuncia. Catálogo: dejar de pedir una pieza desde una fecha.                                                                                                                                                                                                                                                      |
| `sup`          | Consultar, filtrar y exportar la actividad. La ocupación del predio, armar una zona con su sector y un depósito con su estantería.                                                                                                                                                                                                                                                                                       |
| `sis`          | Alta de una persona hasta que elige su contraseña con el enlace del correo y entra; roles con un clic; acceso puntual con motivo; sacar y devolver el acceso; administrador de área; actividad; avisos por correo de otra persona; textos de los avisos; panel de permisos y cambio de sucursal; horarios de acceso (el intento fuera de horario y su aviso, la sesión que se corta, la confirmación, a quién se avisa). |

`scripts/e2e-real/datos.php` agrega, después de sembrar, los avisos, el texto de aviso, la compañía, la marca y el vehículo sin caso que todavía ninguna pantalla puede crear (los emiten módulos que faltan). El correo no sale: el enlace se lee del log de Laravel del runner. Cada test falla ante un error de consola, un error de la página o una respuesta 5xx (`e2e-real/support/test.ts`).

No corre en CI (necesita el backend): se corre en local o en la máquina de QA antes de la puerta de staging.
