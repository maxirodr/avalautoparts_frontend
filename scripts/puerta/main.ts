/**
 * `npm run puerta -- --modulo=<modulo> [--runners=N] [--usuarios=a,b] [--acciones=x,y]`:
 * cada acción de un módulo terminado, con los 12 usuarios, contra el backend real. Ver docs/puerta.md.
 */
import type { ChildProcess } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { stopService } from '../e2e-real/processes.ts'
import { soltarCandado, tomarCandado } from './candado.ts'
import { commit, elegir, salidaDe } from './comandos.ts'
import { huecosDeCobertura } from './cobertura.ts'
import { cargarEscenarios } from './escenarios.ts'
import { cargarEsperado, usuariosDe } from './esperado.ts'
import { guardarInforme } from './guardar.ts'
import { correrHijo } from './hijo.ts'
import { correrHistorias, historiasDelModulo } from './historias.ts'
import {
  armarInforme,
  completar,
  esVerde,
  respaldarSinPantalla,
  totales,
  type DatosDelInforme,
} from './informe.ts'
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
  await tomarCandado(
    `${modulo} desde ${frontendDir} (pid ${process.pid}, ${new Date().toISOString()})`,
    decir,
  )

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
  const llamadas = completar(
    partes.flatMap(({ celdas }) => celdas),
    conRuta,
    usuarios,
  )
  const datos: DatosDelInforme = {
    fecha: new Date().toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' }),
    commits: { front: commit(frontendDir), backend: commit(backendDir) },
    esperado,
    usuarios,
    huecos,
    acciones: llamadas,
    pantallas: respaldarSinPantalla(
      completar(
        partes.flatMap(({ pantallas }) => pantallas),
        conPantalla,
        usuarios,
      ),
      llamadas,
    ),
    comprobaciones: partes.flatMap(({ comprobaciones }) => comprobaciones),
    historias,
  }
  // Recortada, sobre una base usada o contra otro esperado: no es la corrida que cierra el módulo.
  const parcial = [
    values.usuarios,
    values.acciones,
    values.partes,
    process.env.PUERTA_REUSAR_BASE,
    carpetaEsperado,
  ].some((filtro) => filtro !== undefined)
  const informes = guardarInforme({
    modulo,
    texto: `${armarInforme(datos).trimEnd()}\n`,
    parcial,
    informesDir: desdeElFront(process.env.PUERTA_INFORME_DIR, '.e2e-real/informes'),
    frontendDir,
    backendDir,
  })

  decir(`Llamadas directas — ${totales(datos.acciones)}`)
  decir(`Pantallas — ${totales(datos.pantallas)}`)
  const ajenas = historias.filter(({ estado }) => estado === 'de otra entrega').length
  const bien = historias.filter(({ estado }) => estado === 'bien').length
  decir(`Historias — ${bien} de ${historias.length - ajenas} bien · ${ajenas} de otra entrega`)
  for (const informe of informes) decir(`Informe: ${informe}`)
  decir(esVerde(datos) ? 'La puerta PASÓ.' : 'La puerta NO PASÓ.')
  return esVerde(datos) ? 0 : 1
}

try {
  process.exitCode = await main()
} catch (error) {
  process.stderr.write(`[puerta] ${error instanceof Error ? error.message : String(error)}\n`)
  process.exitCode = 1
} finally {
  soltarCandado()
}
