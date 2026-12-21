/**
 * `npm run e2e:puerta [-- adm ven …]`: la puerta de roles (plan de pruebas §4). Un runner por rol,
 * cada uno con su usuario, su base, su backend y su front; como mucho E2E_MAX_PARALELO (4) a la vez.
 * Informa el resultado de cada rol y termina en error si alguno falla o no corrió ningún test.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { ROLES } from '../../e2e-real/support/roles.ts'
import { stopService } from './processes.ts'

const TOPE_POR_DEFECTO = 4
const frontendDir = resolve(import.meta.dirname, '..', '..')
const enMarcha = new Set<ChildProcess>()

interface Resultado {
  slug: string
  pasaron: number
  fallaron: number
  salteados: number
  motivo: string | null
  segundos: number
}

function decir(texto: string): void {
  process.stdout.write(`[e2e:puerta] ${texto}\n`)
}

function contar(informe: string): Pick<Resultado, 'pasaron' | 'fallaron' | 'salteados'> | null {
  if (!existsSync(informe)) return null
  const leido: unknown = JSON.parse(readFileSync(informe, 'utf8'))
  const stats: unknown =
    typeof leido === 'object' && leido !== null && 'stats' in leido ? leido.stats : null
  if (typeof stats !== 'object' || stats === null) return null
  const numero = (clave: string): number => {
    const valor: unknown = Reflect.get(stats, clave)
    return typeof valor === 'number' ? valor : 0
  }
  return {
    pasaron: numero('expected'),
    // Uno que pasó recién al reintentar tampoco es verde.
    fallaron: numero('unexpected') + numero('flaky'),
    salteados: numero('skipped'),
  }
}

function motivoDeFalla(codigo: number, cuenta: ReturnType<typeof contar>): string | null {
  if (cuenta === null) return 'no llegó a correr los tests'
  if (cuenta.fallaron > 0) return `${cuenta.fallaron} fallaron`
  if (cuenta.pasaron === 0) return 'no corrió ningún test'
  if (cuenta.salteados > 0) return `${cuenta.salteados} salteados`
  return codigo === 0 ? null : `terminó con código ${codigo}`
}

async function correrRol(slug: string): Promise<Resultado> {
  const carpeta = resolve(frontendDir, '.e2e-real', slug)
  mkdirSync(carpeta, { recursive: true })
  const informe = resolve(carpeta, 'informe.json')
  // El de una corrida anterior daría un verde falso.
  rmSync(informe, { force: true })
  const salida = openSync(resolve(carpeta, 'salida.log'), 'w')
  const empezo = Date.now()
  decir(`${slug}: empieza`)
  const hijo = spawn(
    process.execPath,
    [
      resolve(import.meta.dirname, 'main.ts'),
      `e2e-real/${slug}/`,
      '--reporter=list,json',
      '--forbid-only',
    ],
    {
      cwd: frontendDir,
      env: { ...process.env, E2E_SUFFIX: slug, PLAYWRIGHT_JSON_OUTPUT_NAME: informe },
      stdio: ['ignore', salida, salida],
      windowsHide: true,
      detached: process.platform !== 'win32',
    },
  )
  closeSync(salida)
  enMarcha.add(hijo)
  const codigo = await new Promise<number>((listo) => {
    hijo.once('error', () => {
      listo(1)
    })
    hijo.once('close', (code) => {
      listo(code ?? 1)
    })
  })
  enMarcha.delete(hijo)
  const cuenta = contar(informe)
  const motivo = motivoDeFalla(codigo, cuenta)
  const segundos = Math.round((Date.now() - empezo) / 1000)
  decir(`${slug}: ${motivo === null ? 'PASÓ' : `FALLÓ (${motivo})`} en ${segundos} s`)
  return { slug, pasaron: 0, fallaron: 0, salteados: 0, ...cuenta, motivo, segundos }
}

function rolesPedidos(): string[] {
  const todos = Object.keys(ROLES)
  const pedidos = process.argv.slice(2)
  const desconocidos = pedidos.filter((slug) => !todos.includes(slug))
  if (desconocidos.length > 0) {
    throw new Error(`No existe: ${desconocidos.join(', ')}. Los roles son: ${todos.join(', ')}.`)
  }
  return pedidos.length === 0 ? todos : [...new Set(pedidos)]
}

function tope(): number {
  const valor = Number(process.env.E2E_MAX_PARALELO ?? TOPE_POR_DEFECTO)
  if (!Number.isInteger(valor) || valor < 1 || valor > TOPE_POR_DEFECTO) {
    throw new Error(`E2E_MAX_PARALELO va de 1 a ${TOPE_POR_DEFECTO}: la máquina es compartida.`)
  }
  return valor
}

for (const senal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
  process.on(senal, () => {
    for (const hijo of enMarcha) stopService(hijo)
    process.exit(130)
  })
}

async function main(): Promise<number> {
  const roles = rolesPedidos()
  const pendientes = [...roles]
  const resultados: Resultado[] = []
  const trabajar = async () => {
    for (let slug = pendientes.shift(); slug !== undefined; slug = pendientes.shift()) {
      resultados.push(await correrRol(slug))
    }
  }
  await Promise.all(Array.from({ length: tope() }, trabajar))

  decir('Resultado por rol:')
  for (const slug of roles) {
    const uno = resultados.find((resultado) => resultado.slug === slug)
    if (uno === undefined) continue
    const estado = uno.motivo === null ? 'PASÓ ' : 'FALLÓ'
    const falla = uno.motivo === null ? '' : ` — ${uno.motivo} (ver .e2e-real/${slug}/salida.log)`
    decir(`  ${estado} ${slug}: ${uno.pasaron} pasaron, ${uno.fallaron} fallaron${falla}`)
  }
  const verde =
    resultados.length === roles.length && resultados.every(({ motivo }) => motivo === null)
  decir(verde ? 'La puerta PASÓ.' : 'La puerta NO PASÓ.')
  return verde ? 0 : 1
}

try {
  process.exitCode = await main()
} catch (error) {
  process.stderr.write(`[e2e:puerta] ${error instanceof Error ? error.message : String(error)}\n`)
  process.exitCode = 1
}
