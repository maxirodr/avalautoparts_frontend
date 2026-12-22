/**
 * `npm run puerta -- --modulo=<modulo> [--runners=N] [--usuarios=a,b] [--acciones=x,y]`:
 * cada acción de un módulo terminado, con los 12 usuarios, contra el backend real. Ver docs/puerta.md.
 */
import { spawnSync, type ChildProcess } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { stopService } from '../e2e-real/processes.ts'
import { huecosDeCobertura } from './cobertura.ts'
import { cargarEscenarios } from './escenarios.ts'
import { cargarEsperado, usuariosDe } from './esperado.ts'
import { correrHijo } from './hijo.ts'
import { correrHistorias, historiasDelModulo } from './historias.ts'
import { armarInforme, completar, esVerde, totales, type DatosDelInforme } from './informe.ts'
import { lanzarRunner, repartir, SIN_LIMITES } from './reparto.ts'
import { leerRutas } from './rutas.ts'

const MAXIMO = 4
const frontendDir = resolve(import.meta.dirname, '..', '..')
const enMarcha = new Set<ChildProcess>()

const decir = (texto: string) => process.stdout.write(`[puerta] ${texto}\n`)
const desdeElFront = (variable: string | undefined, porDefecto: string) =>
  resolve(frontendDir, variable ?? porDefecto)

for (const senal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
  process.on(senal, () => {
    for (const hijo of enMarcha) stopService(hijo)
    process.exit(130)
  })
}

function salidaDe(comando: string, args: string[], cwd: string): string {
  const { status, stdout, stderr } = spawnSync(comando, args, {
    cwd,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 64 * 1024 * 1024,
  })
  if (status !== 0) throw new Error(`Falló ${comando} ${args.join(' ')}: ${stdout}${stderr}`)
  return stdout.trim()
}

function commit(carpeta: string): string {
  const corto = salidaDe('git', ['rev-parse', '--short', 'HEAD'], carpeta)
  const sucio = salidaDe('git', ['status', '--porcelain'], carpeta) !== ''
  return sucio ? `${corto} con cambios sin commitear` : corto
}

/** Lo pedido por parámetro, o todo. Lo que se deja afuera sale "sin probar": nunca en verde. */
function elegir(pedido: string | undefined, todos: string[], que: string): string[] {
  if (pedido === undefined) return todos
  const elegidos = pedido.split(',')
  const desconocidos = elegidos.filter((uno) => !todos.includes(uno))
  if (desconocidos.length > 0) throw new Error(`No existe ${que}: ${desconocidos.join(', ')}.`)
  return elegidos
}

/** Siempre la misma en esta máquina: con otra no se podría reusar la semilla. */
function fijarContrasena(): void {
  if ((process.env.E2E_PASSWORD ?? '') !== '') return
  const archivo = resolve(frontendDir, '.e2e-real', 'clave')
  if (!existsSync(archivo)) {
    mkdirSync(dirname(archivo), { recursive: true })
    writeFileSync(archivo, randomBytes(18).toString('base64url'))
  }
  process.env.E2E_PASSWORD = readFileSync(archivo, 'utf8').trim()
}

async function main(): Promise<number> {
  const { values } = parseArgs({
    options: {
      modulo: { type: 'string' },
      runners: { type: 'string', default: '2' },
      usuarios: { type: 'string' },
      acciones: { type: 'string' },
      partes: { type: 'string' },
    },
  })
  const { modulo } = values
  if (modulo === undefined || !/^[a-z0-9]+$/.test(modulo)) {
    throw new Error('Falta el módulo: npm run puerta -- --modulo=identidad')
  }
  const cantidad = Number(values.runners)
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > MAXIMO) {
    throw new Error(`--runners va de 1 a ${MAXIMO}: la máquina es compartida.`)
  }

  const backendDir = desdeElFront(process.env.E2E_BACKEND_DIR, '../avalautoparts_backend')
  const carpetaEsperado = process.env.PUERTA_ESPERADO_DIR
  const archivoEsperado = resolve(
    carpetaEsperado ?? resolve(backendDir, 'docs/qa/puertas/esperado'),
    `${modulo}.json`,
  )
  if (!existsSync(archivoEsperado)) throw new Error(`Falta lo esperado: ${archivoEsperado}`)
  const esperado = cargarEsperado(archivoEsperado)
  const listado = salidaDe('php', ['artisan', 'route:list', '--json'], backendDir)
  const rutas = leerRutas(listado)
  const escenarios = await cargarEscenarios(modulo)
  const huecos = huecosDeCobertura({
    esperado,
    rutas: rutas.map(({ nombre }) => nombre),
    escenarios: Object.keys(escenarios),
  })
  for (const hueco of huecos) decir(`Falta cubrir: ${hueco}`)

  fijarContrasena()
  const trabajo = resolve(frontendDir, '.e2e-real', `puerta-${modulo}`)
  mkdirSync(trabajo, { recursive: true })
  const archivoRutas = resolve(trabajo, 'rutas.json')
  writeFileSync(archivoRutas, listado)

  const usuarios = usuariosDe(esperado)
  const elegidos = elegir(values.usuarios, usuarios, 'el usuario')
  const conRuta = esperado.acciones.filter((accion) => accion.rutas.length > 0)
  const conPantalla = esperado.acciones.filter(({ pantalla }) => pantalla)
  const ids = esperado.acciones.map(({ id }) => id)
  const partesPedidas = elegir(values.partes, ['llamadas', 'pantallas', 'historias'], 'la parte')
  const acciones = elegir(values.acciones, ids, 'la acción')
  if (process.env.PUERTA_REUSAR_BASE === undefined) {
    const bitacora = resolve(trabajo, 'semilla.log')
    decir(`Semilla de las bases (ver ${bitacora})`)
    const env = { ...SIN_LIMITES, E2E_SUFFIX: 'psemilla' }
    const codigo = await correrHijo({ script: 'e2e-real/preparar.ts', env, bitacora, enMarcha })
    if (codigo !== 0) throw new Error(`No se pudo sembrar: ver ${bitacora}`)
  }
  const partes = await Promise.all(
    repartir(elegidos, cantidad).map((suyos, i) =>
      lanzarRunner(
        {
          modulo,
          numero: i + 1,
          usuarios: suyos,
          acciones,
          archivoEsperado,
          archivoRutas,
          partes: partesPedidas.join(','),
          trabajo,
        },
        enMarcha,
        decir,
      ),
    ),
  )

  const historias = await correrHistorias(
    {
      modulo,
      historias: historiasDelModulo(resolve(backendDir, 'docs/historias'), modulo),
      trabajo,
      pedidas: partesPedidas.includes('historias'),
    },
    enMarcha,
    decir,
  )
  if (process.env.PUERTA_REUSAR_BASE !== undefined) {
    huecos.push(
      'Se corrió sobre una base ya usada (PUERTA_REUSAR_BASE): sirve para probar, no para cerrar.',
    )
  }
  const datos: DatosDelInforme = {
    fecha: new Date().toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' }),
    commits: { front: commit(frontendDir), backend: commit(backendDir) },
    esperado,
    usuarios,
    huecos,
    acciones: completar(
      partes.flatMap(({ celdas }) => celdas),
      conRuta,
      usuarios,
    ),
    pantallas: completar(
      partes.flatMap(({ pantallas }) => pantallas),
      conPantalla,
      usuarios,
    ),
    comprobaciones: partes.flatMap(({ comprobaciones }) => comprobaciones),
    historias,
  }
  const informe = resolve(
    desdeElFront(process.env.PUERTA_INFORME_DIR, '../avalautoparts_backend/docs/qa/puertas'),
    `${modulo}.md`,
  )
  mkdirSync(dirname(informe), { recursive: true })
  writeFileSync(informe, `${armarInforme(datos).trimEnd()}\n`)

  decir(`Llamadas directas — ${totales(datos.acciones)}`)
  decir(`Pantallas — ${totales(datos.pantallas)}`)
  const bien = historias.filter(({ estado }) => estado === 'bien').length
  decir(`Historias — ${bien} de ${historias.length} bien`)
  decir(`Informe: ${informe}`)
  decir(esVerde(datos) ? 'La puerta PASÓ.' : 'La puerta NO PASÓ.')
  return esVerde(datos) ? 0 : 1
}

try {
  process.exitCode = await main()
} catch (error) {
  process.stderr.write(`[puerta] ${error instanceof Error ? error.message : String(error)}\n`)
  process.exitCode = 1
}
