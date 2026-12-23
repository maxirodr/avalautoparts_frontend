import type { ChildProcess } from 'node:child_process'
import { existsSync, mkdirSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { backendEnv, E2E_DATABASE_PATTERN, type RunnerConfig } from './config.ts'
import { log, runToEnd, startService, waitForUrl } from './processes.ts'
import { dejarSembrada } from './semilla.ts'

const STORAGE_DIRS = [
  'app/private',
  'app/public',
  'framework/cache/data',
  'framework/sessions',
  'framework/testing',
  'framework/views',
  'logs',
]

/** Sin el cliente `mysql`: PDO desde PHP. Solo CREATE IF NOT EXISTS; nunca DROP. */
const CREATE_DATABASE_PHP = [
  "$db = getenv('E2E_TARGET_DB');",
  "if (!preg_match('/^avalautoparts_e2e_[a-z0-9]{1,16}$/', $db)) { fwrite(STDERR, 'base no e2e'); exit(2); }",
  "$pdo = new PDO('mysql:host='.getenv('DB_HOST').';port='.getenv('DB_PORT'), getenv('DB_USERNAME'), getenv('DB_PASSWORD'));",
  "$pdo->exec('CREATE DATABASE IF NOT EXISTS `'.$db.'` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');",
].join(' ')

/** Arranca Laravel con el entorno del runner y cuenta a qué base y carpeta quedó apuntando. */
const WHOAMI_PHP = [
  "require 'vendor/autoload.php';",
  "$app = require 'bootstrap/app.php';",
  '$app->make(Illuminate\\Contracts\\Console\\Kernel::class)->bootstrap();',
  'echo json_encode([',
  "'database' => Illuminate\\Support\\Facades\\DB::connection()->getDatabaseName(),",
  "'environment' => app()->environment(),",
  "'storage' => storage_path(),",
  "'configCached' => app()->configurationIsCached(),",
  ']);',
].join(' ')

function samePath(a: string, b: string): boolean {
  const normalize = (path: string) => resolve(path).replaceAll('\\', '/').toLowerCase()
  return normalize(a) === normalize(b)
}

/** Corta antes de migrar si Laravel no quedó apuntando a la base e2e del runner. */
function assertPointsToE2eDatabase(config: RunnerConfig, env: NodeJS.ProcessEnv): void {
  const raw = runToEnd('php', ['-r', WHOAMI_PHP], { cwd: config.backendDir, env })
  const parsed: unknown = JSON.parse(raw.trim().split('\n').at(-1) ?? '{}')
  const seen = typeof parsed === 'object' && parsed !== null ? parsed : {}
  const field = (key: string): unknown => (key in seen ? Reflect.get(seen, key) : undefined)
  const problems: string[] = []
  if (field('database') !== config.database || !E2E_DATABASE_PATTERN.test(config.database)) {
    problems.push(`base "${String(field('database'))}" (se esperaba "${config.database}")`)
  }
  if (field('environment') === 'production') problems.push('APP_ENV=production')
  if (field('configCached') !== false) problems.push('config cacheada (bootstrap/cache/config.php)')
  if (
    typeof field('storage') !== 'string' ||
    !samePath(String(field('storage')), config.storageDir)
  ) {
    problems.push(`storage "${String(field('storage'))}"`)
  }
  if (problems.length > 0) {
    throw new Error(`El backend no quedó aislado, no se toca ninguna base: ${problems.join('; ')}`)
  }
}

export function prepareBackend(config: RunnerConfig): void {
  if (!existsSync(resolve(config.backendDir, 'artisan'))) {
    throw new Error(`No encuentro el backend en ${config.backendDir} (E2E_BACKEND_DIR).`)
  }
  for (const dir of STORAGE_DIRS) mkdirSync(resolve(config.storageDir, dir), { recursive: true })
  const env = backendEnv(config)

  log(`Base ${config.database}: creando si falta`)
  runToEnd('php', ['-r', CREATE_DATABASE_PHP], {
    cwd: config.backendDir,
    env: { ...env, E2E_TARGET_DB: config.database },
  })
  assertPointsToE2eDatabase(config, env)

  // Lo guardado por la base anterior no vale para esta.
  rmSync(resolve(config.storageDir, 'framework/cache/data'), { recursive: true, force: true })
  mkdirSync(resolve(config.storageDir, 'framework/cache/data'), { recursive: true })
  dejarSembrada(config, resolve(import.meta.dirname, '..', '..'))
}

const imagickArgs = ({ imagickDir }: RunnerConfig): string[] =>
  imagickDir === null ? [] : ['-d', `extension=${resolve(imagickDir, 'php_imagick.dll')}`]

/** Sin releer el código en cada request: con la máquina cargada, la mitad del tiempo de cada uno. */
const SIN_RELEER = Object.entries({
  variables_order: 'EGPCS',
  'opcache.validate_timestamps': '0',
  'opcache.memory_consumption': '256',
  'opcache.max_accelerated_files': '20000',
  realpath_cache_size: '16M',
  realpath_cache_ttl: '3600',
}).flatMap(([clave, valor]) => ['-d', `${clave}=${valor}`])

/**
 * `php -S` directo y no `artisan serve`: el servidor embebido no pone las variables del entorno
 * en `$_ENV`/`$_SERVER` (variables_order=GPCS), y Laravel solo lee LARAVEL_STORAGE_PATH de ahí;
 * `artisan serve` no deja pasarle `-d` al proceso hijo. Es el mismo router que usa `artisan serve`.
 */
export async function startBackend(config: RunnerConfig): Promise<ChildProcess> {
  const logFile = resolve(config.logsDir, 'backend.log')
  const router = resolve(
    config.backendDir,
    'vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php',
  )
  const child = startService(
    'php',
    [...SIN_RELEER, ...imagickArgs(config), '-S', `127.0.0.1:${config.backendPort}`, router],
    { cwd: resolve(config.backendDir, 'public'), env: backendEnv(config), logFile },
  )
  log(`Backend en http://127.0.0.1:${config.backendPort} (log: ${logFile})`)
  // php -S atiende de a uno: el primer pedido arranca Laravel en frío y, con la máquina cargada,
  // tarda. Cada intento espera más y el plazo total deja margen antes de darlo por caído.
  await waitForUrl(`http://127.0.0.1:${config.backendPort}/api/health`, child, {
    timeoutMs: 180_000,
    intentoMs: 30_000,
    logFile,
  })
  return child
}
