import { spawn, type ChildProcess } from 'node:child_process'
import { closeSync, existsSync, openSync, readFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { z } from 'zod'
import type { Comprobacion } from './informe.ts'
import type { Celda } from './veredicto.ts'

const celdas = z.array(
  z.object({
    accion: z.string(),
    usuario: z.string(),
    esperado: z.enum(['si', 'no', 'regla', 'vacio', 'sin definir']),
    estado: z.enum([
      'hizo',
      'rechazado',
      'frenado por regla',
      'vacio',
      'falla',
      'contradicción 404',
      'sin probar',
      'sin definir',
    ]),
    detalle: z.string().nullable(),
  }),
)
const resultado = z.object({
  celdas,
  pantallas: celdas,
  comprobaciones: z.array(
    z.object({
      que: z.string(),
      estado: z.enum(['bien', 'falla', 'sin probar']),
      detalle: z.string().nullable(),
    }),
  ),
})

/** Los límites de entrada frenarían a la puerta, no a un atacante: esos los prueba el backend. */
const SIN_LIMITES = {
  // Entrar cuesta mucho procesador a propósito; acá se entra cientos de veces.
  BCRYPT_ROUNDS: '4',
  LOGIN_MAX_POR_USUARIO: '100000',
  LOGIN_MAX_POR_IP: '100000',
  LOGIN_VENTANA_SEGUNDOS: '1',
  RECUPERACION_MAX_POR_CORREO: '100000',
  RECUPERACION_MAX_POR_IP: '100000',
  RECUPERACION_VENTANA_SEGUNDOS: '1',
  API_RATE_LIMIT_PER_MINUTE: '100000',
}

/** Reparte de a uno, para que ningún runner quede con mucho más trabajo. */
export function repartir(usuarios: string[], cantidad: number): string[][] {
  return Array.from({ length: cantidad }, (_, i) =>
    usuarios.filter((_usuario, j) => j % cantidad === i),
  ).filter((suyos) => suyos.length > 0)
}

export interface TrabajoDeRunner {
  modulo: string
  numero: number
  usuarios: string[]
  acciones: string[]
  archivoEsperado: string
  archivoRutas: string
  partes: string
  trabajo: string
}

export interface ParteDelRunner {
  celdas: Celda[]
  pantallas: Celda[]
  comprobaciones: Comprobacion[]
}

/** Corre un runner hasta el final y junta lo que probó. Si se cayó, queda como falla. */
export async function lanzarRunner(
  pedido: TrabajoDeRunner,
  enMarcha: Set<ChildProcess>,
  decir: (texto: string) => void,
): Promise<ParteDelRunner> {
  const { modulo, numero, usuarios, trabajo } = pedido
  const salida = resolve(trabajo, `runner-${numero}.json`)
  const bitacora = resolve(trabajo, `runner-${numero}.log`)
  // Lo de una corrida anterior daría un verde falso.
  rmSync(salida, { force: true })
  const log = openSync(bitacora, 'w')
  decir(`Runner ${numero}: ${usuarios.join(', ')} (ver ${bitacora})`)
  const hijo = spawn(
    process.execPath,
    [
      resolve(import.meta.dirname, 'runner.ts'),
      `--modulo=${modulo}`,
      `--esperado=${pedido.archivoEsperado}`,
      `--rutas=${pedido.archivoRutas}`,
      `--usuarios=${usuarios.join(',')}`,
      `--acciones=${pedido.acciones.join(',')}`,
      `--partes=${pedido.partes}`,
      `--salida=${salida}`,
    ],
    {
      env: { ...process.env, ...SIN_LIMITES, E2E_SUFFIX: `p${modulo.slice(0, 14)}${numero}` },
      stdio: ['ignore', log, log],
      windowsHide: true,
      detached: process.platform !== 'win32',
    },
  )
  closeSync(log)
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
  decir(`Runner ${numero}: terminó con código ${codigo}`)
  const parte = existsSync(salida)
    ? resultado.parse(JSON.parse(readFileSync(salida, 'utf8')))
    : { celdas: [], pantallas: [], comprobaciones: [] }
  if (codigo === 0) return parte
  const que = `El runner ${numero} (${usuarios.join(', ')}) no llegó al final`
  const caida: Comprobacion = { que, estado: 'falla', detalle: `ver ${bitacora}` }
  return { ...parte, comprobaciones: [...parte.comprobaciones, caida] }
}
