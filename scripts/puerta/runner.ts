/**
 * Un runner de la puerta: su base, su backend y una parte de los usuarios. Lo lanza main.ts con
 * --modulo, --esperado, --rutas, --usuarios, --acciones y --salida; no se corre suelto.
 */
import type { ChildProcess } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { prepareBackend, startBackend } from '../e2e-real/backend.ts'
import { readConfig } from '../e2e-real/config.ts'
import { startFrontend } from '../e2e-real/frontend.ts'
import { stopService } from '../e2e-real/processes.ts'
import { correrCelda } from './celda.ts'
import { medida } from './cliente.ts'
import { cargarEscenarios, cargarPantallas } from './escenarios.ts'
import { cargarEsperado, leToca, type AccionEsperada } from './esperado.ts'
import type { Contexto } from './escenario.ts'
import { comprobarFueraDeHorario } from './fueraDeHorario.ts'
import type { Comprobacion } from './informe.ts'
import { Mundo } from './mundo.ts'
import { Navegador } from './navegador.ts'
import { crearAdministradorDeArea } from './personas.ts'
import { leerRutas } from './rutas.ts'
import { ADMINISTRADOR_DE_AREA, FUERA_DE_HORARIO } from './usuarios.ts'
import type { Celda } from './veredicto.ts'

const frontendDir = resolve(import.meta.dirname, '..', '..')
const servicios: ChildProcess[] = []
let navegador: Navegador | null = null

async function bajarTodo(): Promise<void> {
  await navegador?.cerrar().catch(() => null)
  for (const servicio of servicios.splice(0).reverse()) stopService(servicio)
}

for (const senal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
  process.on(senal, () => {
    void bajarTodo().then(() => process.exit(130))
  })
}

const { values } = parseArgs({
  options: {
    modulo: { type: 'string', default: '' },
    esperado: { type: 'string', default: '' },
    rutas: { type: 'string', default: '' },
    usuarios: { type: 'string', default: '' },
    acciones: { type: 'string', default: '' },
    partes: { type: 'string', default: '' },
    salida: { type: 'string', default: '' },
  },
})

async function correr(): Promise<void> {
  const esperado = cargarEsperado(values.esperado)
  const rutas = leerRutas(readFileSync(values.rutas, 'utf8'))
  const escenarios = await cargarEscenarios(values.modulo)
  const definiciones = await cargarPantallas(values.modulo)
  const ids = values.acciones.split(',')
  const partes = values.partes.split(',')
  const elegidas = esperado.acciones.filter(({ id }) => ids.includes(id))
  const llamadas = partes.includes('llamadas')
    ? elegidas.filter((accion) => accion.rutas.length > 0)
    : []
  const enPantalla = partes.includes('pantallas') ? elegidas.filter(({ pantalla }) => pantalla) : []

  const config = await readConfig(frontendDir)
  mkdirSync(config.logsDir, { recursive: true })
  if (process.env.PUERTA_REUSAR_BASE === undefined) prepareBackend(config)
  servicios.push(await startBackend(config))
  if (enPantalla.length > 0) {
    servicios.push(await startFrontend(config, frontendDir))
    navegador = await Navegador.abrir(config)
  }
  const mundo = new Mundo(config)

  // Con la base reusada, los datos de una corrida no se cruzan con los de la anterior.
  const corrida = Date.now().toString(36).slice(-5)
  const celdas: Celda[] = []
  const pantallas: Celda[] = []
  const comprobaciones: Comprobacion[] = []
  let desde = performance.now()
  // En cada celda y no al final: si el runner se corta, lo probado hasta ahí no se pierde.
  const guardar = () => {
    writeFileSync(values.salida, JSON.stringify({ celdas, pantallas, comprobaciones }))
  }
  for (const usuario of values.usuarios.split(',')) {
    const conSesion = usuario !== FUERA_DE_HORARIO
    const suyas = (acciones: AccionEsperada[]) => acciones.filter((una) => leToca(una, usuario))
    // Un usuario roto no tira a los demás: lo que le faltaba queda sin probar, con la causa.
    const sinProbarLoQueFalta = (lista: Celda[], acciones: AccionEsperada[], causa: string) => {
      const hechas = new Set(
        lista.filter((una) => una.usuario === usuario).map((una) => una.accion),
      )
      for (const accion of suyas(acciones).filter(({ id }) => !hechas.has(id))) {
        const esperado = accion.puede[usuario] ?? 'sin definir'
        lista.push({ accion: accion.id, usuario, esperado, estado: 'sin probar', detalle: causa })
      }
      guardar()
    }
    try {
      if (!conSesion) comprobaciones.push(...(await comprobarFueraDeHorario(mundo, corrida)))
      if (usuario === ADMINISTRADOR_DE_AREA) await crearAdministradorDeArea(mundo)
      const contextoDe = async (parte: string, i: number): Promise<Contexto> => ({
        usuario,
        yo: conSesion ? await mundo.como(usuario) : mundo.anonimo(),
        conSesion,
        mundo,
        // Entero: «administracion» y «administrador-de-area» empiezan igual y van en el mismo runner.
        unico: `${usuario.replaceAll('-', '')}${parte}${i}${corrida}`,
      })
      const anotar = (lista: Celda[], donde: string) => (celda: Celda) => {
        lista.push(celda)
        guardar()
        const { accion, estado, detalle } = celda
        const tardo = `${((performance.now() - desde) / 1000).toFixed(1)} s, ${medida.llamadas} llamadas`
        desde = performance.now()
        medida.llamadas = 0
        process.stdout.write(
          `${usuario} · ${donde}${accion}: ${estado} (${tardo}) ${detalle ?? ''}\n`,
        )
      }
      for (const [i, accion] of suyas(llamadas).entries()) {
        const contexto = await contextoDe('', i)
        const celda = await correrCelda(accion, contexto, escenarios[accion.id], rutas)
        anotar(celdas, '')(celda)
        const sinSesion =
          conSesion && SOSPECHOSAS.has(celda.estado) && !(await sigueAdentro(mundo, usuario))
        if (sinSesion) {
          const causa = await volverAEntrar(mundo, usuario)
          if (causa !== null) throw new Error(causa)
        }
      }
      await navegador?.recorrer(
        suyas(enPantalla),
        definiciones,
        (i) => contextoDe('p', i),
        anotar(pantallas, 'pantalla '),
      )
    } catch (error) {
      const causa = `${usuario} se cortó y no se probó lo que le faltaba: ${mensaje(error)}`
      process.stdout.write(`${causa}\n`)
      sinProbarLoQueFalta(celdas, llamadas, causa)
      sinProbarLoQueFalta(pantallas, enPantalla, causa)
    }
  }
  guardar()
}

const SOSPECHOSAS = new Set<Celda['estado']>(['falla', 'sin probar'])
const mensaje = (error: unknown) => (error instanceof Error ? error.message : String(error))

/** Si la sesión compartida se cayó, la olvida: la próxima celda entra de nuevo. */
async function sigueAdentro(mundo: Mundo, usuario: string): Promise<boolean> {
  const adentro = (await (await mundo.como(usuario)).get('/identidad/me')).codigo !== 401
  if (!adentro) mundo.olvidar(usuario)
  return adentro
}

/** Una sola vez: si tampoco entra, la causa. */
async function volverAEntrar(mundo: Mundo, usuario: string): Promise<string | null> {
  try {
    await mundo.como(usuario)
    return null
  } catch (error) {
    return `perdió la sesión y no pudo volver a entrar (${mensaje(error)})`
  }
}

try {
  await correr()
} catch (error) {
  process.stderr.write(
    `${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`,
  )
  process.exitCode = 1
} finally {
  await bajarTodo()
}
