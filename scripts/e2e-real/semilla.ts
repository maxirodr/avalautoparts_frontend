import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
} from 'node:fs'
import { resolve } from 'node:path'
import { backendEnv, type RunnerConfig } from './config.ts'
import { log, runToEnd } from './processes.ts'

const DATOS_PHP = resolve(import.meta.dirname, 'datos.php')
const LARAGON = 'C:/laragon/bin/mysql'

/** Dónde está `mysqldump`: en E2E_MYSQL_BIN, en Laragon o en el PATH. null: no está. */
function carpetaDeMysql(): string | null {
  const deLaragon = existsSync(LARAGON)
    ? readdirSync(LARAGON).map((version) => `${LARAGON}/${version}/bin/`)
    : []
  const candidatas = [process.env.E2E_MYSQL_BIN, ...deLaragon, ''].filter((c) => c !== undefined)
  const sirve = (carpeta: string) =>
    spawnSync(`${carpeta}mysqldump`, ['--version'], { windowsHide: true }).status === 0
  return candidatas.find(sirve) ?? null
}

/**
 * La semilla sirve mientras no cambie nada de lo que la arma: el código del backend, los datos de
 * más y la contraseña. Con cambios sin commitear no se guarda: el commit no diría cuáles son.
 */
function archivoDeSemilla(config: RunnerConfig, frontendDir: string): string | null {
  const git = (...args: string[]) =>
    runToEnd('git', args, { cwd: config.backendDir, env: process.env })
  if (git('status', '--porcelain', '--', 'app', 'database', 'config', 'composer.lock') !== '') {
    return null
  }
  const partes = [
    git('rev-parse', 'HEAD'),
    readFileSync(DATOS_PHP, 'utf8'),
    config.password,
    process.env.BCRYPT_ROUNDS ?? '',
  ]
  const clave = createHash('sha256').update(partes.join('\n')).digest('hex').slice(0, 16)
  return resolve(frontendDir, '.e2e-real', 'semillas', `${clave}.sql`)
}

function mysql(
  programa: 'mysql' | 'mysqldump',
  args: string[],
  { db }: RunnerConfig,
  archivos: { entrada?: string; salida?: string },
): void {
  const entrada = archivos.entrada === undefined ? 'ignore' : openSync(archivos.entrada, 'r')
  const salida = archivos.salida === undefined ? 'ignore' : openSync(archivos.salida, 'w')
  const { status, stderr } = spawnSync(
    `${carpetaDeMysql() ?? ''}${programa}`,
    ['-h', db.host, '-P', db.port, '-u', db.username, '--default-character-set=utf8mb4', ...args],
    {
      stdio: [entrada, salida, 'pipe'],
      env: { ...process.env, MYSQL_PWD: db.password },
      windowsHide: true,
      encoding: 'utf8',
    },
  )
  for (const abierto of [entrada, salida]) if (typeof abierto === 'number') closeSync(abierto)
  if (status !== 0) throw new Error(`Falló ${programa}: ${stderr}`)
}

function sembrar(config: RunnerConfig): void {
  const opciones = { cwd: config.backendDir, env: backendEnv(config) }
  log(`Base ${config.database}: migrate:fresh + E2eBaseSeeder`)
  runToEnd(
    'php',
    ['artisan', 'migrate:fresh', '--force', '--seed', '--seeder=Database\\Seeders\\E2eBaseSeeder'],
    opciones,
  )
  runToEnd('php', [DATOS_PHP], opciones)
}

/** Se puede guardar y todavía no está. */
export function faltaLaSemilla(config: RunnerConfig, frontendDir: string): boolean {
  const semilla = carpetaDeMysql() === null ? null : archivoDeSemilla(config, frontendDir)
  return semilla !== null && !existsSync(semilla)
}

/**
 * Deja la base del runner recién sembrada. Sembrar tarda minutos: la primera vez se guarda una
 * copia y las que siguen la cargan, sobre la base vaciada. Quien llama ya comprobó que es la e2e.
 */
export function dejarSembrada(config: RunnerConfig, frontendDir: string): void {
  const semilla = carpetaDeMysql() === null ? null : archivoDeSemilla(config, frontendDir)
  if (semilla !== null && existsSync(semilla)) {
    log(`Base ${config.database}: se carga la semilla ${semilla}`)
    runToEnd('php', ['artisan', 'db:wipe', '--force'], {
      cwd: config.backendDir,
      env: backendEnv(config),
    })
    mysql('mysql', [config.database], config, { entrada: semilla })
    return
  }
  sembrar(config)
  if (semilla === null) return
  mkdirSync(resolve(semilla, '..'), { recursive: true })
  const aMedias = `${semilla}.${config.suffix}`
  rmSync(aMedias, { force: true })
  mysql(
    'mysqldump',
    [
      '--single-transaction',
      '--routines',
      '--skip-add-drop-table',
      '--no-tablespaces',
      config.database,
    ],
    config,
    { salida: aMedias },
  )
  // Recién entera toma su nombre: otro runner no puede cargar una copia a medias.
  renameSync(aMedias, semilla)
}
