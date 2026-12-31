import { randomBytes } from 'node:crypto'
import { createServer } from 'node:net'
import { delimiter, resolve } from 'node:path'

/** Todo lo que define un runner: su base, sus puertos, su host, su carpeta de trabajo. */
export interface RunnerConfig {
  suffix: string
  database: string
  backendDir: string
  workDir: string
  storageDir: string
  logsDir: string
  distDir: string
  backendPort: number
  frontPort: number
  frontHost: string
  basePath: string
  frontOrigin: string
  appUrl: string
  password: string
  passwordWasGenerated: boolean
  /** Carpeta con `php_imagick.dll` y sus DLL, si el PHP de la máquina no trae la extensión. */
  imagickDir: string | null
  db: { host: string; port: string; username: string; password: string }
}

const SUFFIX_PATTERN = /^[a-z0-9]{1,16}$/
/** La única forma de base que el runner acepta tocar: nunca la de desarrollo ni la de tests. */
export const E2E_DATABASE_PATTERN = /^avalautoparts_e2e_[a-z0-9]{1,16}$/

function readPort(name: string): number | null {
  const raw = process.env[name]
  if (raw === undefined || raw === '') return null
  const port = Number(raw)
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error(`${name} tiene que ser un puerto entre 1024 y 65535 (vino "${raw}").`)
  }
  return port
}

function freePort(): Promise<number> {
  return new Promise((done, fail) => {
    const server = createServer()
    server.once('error', fail)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address !== null ? address.port : 0
      server.close(() => {
        done(port)
      })
    })
  })
}

function normalizeBasePath(raw: string): string {
  const trimmed = raw.replace(/^\/+|\/+$/g, '')
  if (!/^[a-z0-9-]*(\/[a-z0-9-]+)*$/i.test(trimmed)) {
    // Git Bash convierte "/" o "/aval/" en una ruta de Windows: MSYS_NO_PATHCONV=1 lo evita.
    throw new Error(`E2E_BASE_PATH inválido: "${raw}" (en Git Bash, anteponé MSYS_NO_PATHCONV=1).`)
  }
  return trimmed === '' ? '/' : `/${trimmed}/`
}

export async function readConfig(frontendDir: string): Promise<RunnerConfig> {
  const suffix = process.env.E2E_SUFFIX ?? 'a'
  if (!SUFFIX_PATTERN.test(suffix)) {
    throw new Error(
      `E2E_SUFFIX tiene que ser 1 a 16 letras minúsculas o números (vino "${suffix}").`,
    )
  }
  const database = `avalautoparts_e2e_${suffix}`
  const workDir = resolve(frontendDir, '.e2e-real', suffix)
  const backendPort = readPort('E2E_BACKEND_PORT') ?? (await freePort())
  const frontPort = readPort('E2E_FRONT_PORT') ?? (await freePort())
  const frontHost = process.env.E2E_FRONT_HOST ?? `${suffix}.e2e.localhost`
  const basePath = normalizeBasePath(process.env.E2E_BASE_PATH ?? '/aval/')
  const frontOrigin = `http://${frontHost}:${frontPort}`
  const givenPassword = process.env.E2E_PASSWORD ?? ''

  return {
    suffix,
    database,
    backendDir: resolve(
      frontendDir,
      process.env.E2E_BACKEND_DIR ?? resolve(frontendDir, '..', 'avalautoparts_backend'),
    ),
    workDir,
    storageDir: resolve(workDir, 'storage'),
    logsDir: resolve(workDir, 'logs'),
    distDir: resolve(workDir, 'dist'),
    backendPort,
    frontPort,
    frontHost,
    basePath,
    frontOrigin,
    appUrl: `${frontOrigin}${basePath}`,
    // Sin E2E_PASSWORD se genera una por corrida: nunca hay una contraseña fija en el repo, y si el
    // backend apuntara a otra base el login fallaría en vez de dar un verde falso.
    password: givenPassword === '' ? randomBytes(18).toString('base64url') : givenPassword,
    passwordWasGenerated: givenPassword === '',
    imagickDir: process.env.E2E_IMAGICK_DIR ?? null,
    db: {
      host: process.env.E2E_DB_HOST ?? '127.0.0.1',
      port: process.env.E2E_DB_PORT ?? '3306',
      username: process.env.E2E_DB_USERNAME ?? 'root',
      password: process.env.E2E_DB_PASSWORD ?? '',
    },
  }
}

/** Windows busca las DLL de ImageMagick en el PATH del proceso. */
function imagickEnv(dir: string | null): NodeJS.ProcessEnv {
  return dir === null ? {} : { PATH: `${dir}${delimiter}${process.env.PATH ?? ''}` }
}

/**
 * Variables que se le pasan al proceso PHP. Laravel carga el `.env` del backend como inmutable:
 * lo que ya viene en el entorno del proceso gana, así que esto pisa la base, la sesión y el resto
 * sin tocar el `.env`. Nunca `config:cache` (congelaría un `.env` y mezclaría runners).
 */
export function backendEnv(config: RunnerConfig): NodeJS.ProcessEnv {
  const prefix = `aval_e2e_${config.suffix}_`
  return {
    ...process.env,
    ...imagickEnv(config.imagickDir),
    APP_ENV: 'e2e',
    APP_DEBUG: 'false',
    APP_URL: config.frontOrigin,
    // Con la subcarpeta: es la base de los enlaces de los correos.
    FRONTEND_URL: config.appUrl,
    LARAVEL_STORAGE_PATH: config.storageDir,
    DB_CONNECTION: 'mysql',
    DB_HOST: config.db.host,
    DB_PORT: config.db.port,
    DB_DATABASE: config.database,
    DB_USERNAME: config.db.username,
    DB_PASSWORD: config.db.password,
    SESSION_DRIVER: 'database',
    SESSION_COOKIE: `${prefix}session`,
    SESSION_DOMAIN: 'null',
    SANCTUM_STATEFUL_DOMAINS: `${config.frontHost}:${config.frontPort}`,
    CORS_ALLOWED_ORIGINS: config.frontOrigin,
    CACHE_STORE: process.env.E2E_CACHE ?? 'database',
    CACHE_LIMITER: process.env.E2E_CACHE ?? 'database',
    CACHE_PREFIX: `${prefix}cache_`,
    QUEUE_CONNECTION: 'sync',
    MAIL_MAILER: 'log',
    // El correo se lee de `storage/logs/laravel.log`: con LOG_STACK=daily (la plantilla de
    // producción) saldría a un archivo por día y la puerta no encontraría ningún enlace.
    LOG_CHANNEL: 'stack',
    LOG_STACK: 'single',
    BROADCAST_CONNECTION: 'log',
    FORCE_HTTPS: 'false',
    E2E_PASSWORD: config.password,
  }
}
