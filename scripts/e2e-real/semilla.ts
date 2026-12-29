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
  writeFileSync,
} from 'node:fs'
import { resolve } from 'node:path'
import { z } from 'zod'
import { backendEnv, type RunnerConfig } from './config.ts'
import { log, runToEnd } from './processes.ts'

const DATOS_PHP = resolve(import.meta.dirname, 'datos.php')

/** Todos los scripts de datos de esta carpeta: `datos.php` incluye otros (`datos-predio.php`). */
const scriptsDeDatos = (): string[] =>
  readdirSync(import.meta.dirname)
    .filter((archivo) => archivo.endsWith('.php'))
    .sort()
    .map((archivo) => `${archivo}\n${readFileSync(resolve(import.meta.dirname, archivo), 'utf8')}`)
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
    ...scriptsDeDatos(),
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

/** Se puede guardar y no hay una copia que se pueda probar limpia. */
export function faltaLaSemilla(config: RunnerConfig, frontendDir: string): boolean {
  const semilla = carpetaDeMysql() === null ? null : archivoDeSemilla(config, frontendDir)
  return semilla !== null && descartarSiNoEsLimpia(semilla) === null
}

/**
 * Deja la base del runner recién sembrada. Sembrar tarda minutos: la primera vez se guarda una
 * copia y las que siguen la cargan, sobre la base vaciada. Quien llama ya comprobó que es la e2e.
 */
export function dejarSembrada(config: RunnerConfig, frontendDir: string): void {
  const semilla = carpetaDeMysql() === null ? null : archivoDeSemilla(config, frontendDir)
  const huella = semilla === null ? null : descartarSiNoEsLimpia(semilla)
  if (semilla !== null && huella !== null) {
    log(`Base ${config.database}: se carga la copia ${semilla}, ${describir(huella)}, verificada`)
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
  const nueva: Huella = {
    backend: runToEnd('git', ['rev-parse', 'HEAD'], { cwd: config.backendDir, env: process.env }),
    sembrada: new Date().toISOString(),
    base: config.database,
    sha256: sha256De(aMedias),
  }
  writeFileSync(huellaDe(semilla), JSON.stringify(nueva))
  // Recién entera toma su nombre: otro runner no puede cargar una copia a medias.
  renameSync(aMedias, semilla)
  log(`Base ${config.database}: copia limpia guardada en ${semilla}, ${describir(nueva)}`)
}

/**
 * La copia se toma apenas termina de sembrar, antes de que nadie use la base, y su huella lo
 * anota: commit del backend, hora y sha256 del volcado (que trae todas las tablas con sus filas).
 * Se carga solo si el archivo sigue dando ese sha256; si no, se borra y se siembra de nuevo.
 */
const huellaSchema = z.object({
  backend: z.string(),
  sembrada: z.string(),
  base: z.string(),
  sha256: z.string(),
})
type Huella = z.infer<typeof huellaSchema>

const huellaDe = (semilla: string) => `${semilla}.huella.json`
const sha256De = (archivo: string) =>
  createHash('sha256').update(readFileSync(archivo)).digest('hex')
const describir = ({ backend, sembrada, base, sha256 }: Huella) =>
  `sembrada ${sembrada} en ${base} con el backend ${backend.slice(0, 7)}, sha256 ${sha256.slice(0, 12)}`

function descartarSiNoEsLimpia(semilla: string): Huella | null {
  if (!existsSync(semilla)) return null
  const leida = existsSync(huellaDe(semilla)) ? leerHuella(huellaDe(semilla)) : null
  if (leida?.sha256 === sha256De(semilla)) return leida
  log(
    `La copia ${semilla} no se puede probar limpia (sin huella o con otro sha256): se siembra de nuevo`,
  )
  rmSync(semilla, { force: true })
  rmSync(huellaDe(semilla), { force: true })
  return null
}

function leerHuella(archivo: string): Huella | null {
  const leida = huellaSchema.safeParse(JSON.parse(readFileSync(archivo, 'utf8')))
  return leida.success ? leida.data : null
}
