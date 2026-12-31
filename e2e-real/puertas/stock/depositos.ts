import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { como } from '../predio/datos.ts'

const estanteria = z.object({ uuid: z.string(), nombre: z.string() })
const deposito = z.object({ uuid: z.string(), estanterias: z.array(estanteria) })

const losDepositos = (mundo: Mundo) =>
  como(mundo, 'supervision', (c) => c.get('/stock/depositos'), z.array(deposito))

/** Un depósito de autopartes propio de la puerta: los datos de prueba no traen ninguno. */
async function armarDeposito(mundo: Mundo): Promise<string> {
  const [primero] = await losDepositos(mundo)
  if (primero !== undefined) return primero.uuid
  const nuevo = await como(
    mundo,
    'supervision',
    (c) =>
      c.post('/predio/ubicaciones', {
        nombre: 'Depósito de la puerta',
        tipo: 'propia',
        funciones: ['guarda_autopartes'],
      }),
    z.object({ uuid: z.string() }),
  )
  return nuevo.uuid
}

const armados = new WeakMap<Mundo, Promise<string>>()

export function unDeposito(mundo: Mundo): Promise<string> {
  const ya = armados.get(mundo)
  if (ya !== undefined) return ya
  const nuevo = armarDeposito(mundo)
  armados.set(mundo, nuevo)
  return nuevo
}

const estanterias = async (mundo: Mundo) =>
  (await losDepositos(mundo)).flatMap((uno) => uno.estanterias)

export const nombreNuevo = (unico: string) => `E${unico}${randomUUID().slice(0, 4)}`.slice(0, 40)

export async function crearEstanteria(mundo: Mundo, nombre: string, tipo?: 'sector_deposito') {
  const uuid = await unDeposito(mundo)
  const cuerpo = { nombre, capacidad: 10, ...(tipo === undefined ? {} : { tipo }) }
  return como(
    mundo,
    'supervision',
    (c) => c.post(`/stock/depositos/${uuid}/estanterias`, cuerpo),
    estanteria,
  )
}

export const depositos: Escenarios = {
  'depositos-ver': async ({ yo, mundo, unico }) => {
    const nombre = nombreNuevo(unico)
    await crearEstanteria(mundo, nombre)
    return {
      hacer: async () => [await yo.get('/stock/depositos')],
      trajo: ([respuesta]) => respuesta?.texto.includes(nombre) === true,
    }
  },
  'estanteria-crear': async ({ yo, mundo, unico }) => {
    const uuid = await unDeposito(mundo)
    const nombre = nombreNuevo(unico)
    return {
      hacer: async () => [
        await yo.post(`/stock/depositos/${uuid}/estanterias`, { nombre, capacidad: 10 }),
      ],
      quedoHecho: async () => (await estanterias(mundo)).some((una) => una.nombre === nombre),
    }
  },
  'estanteria-editar': async ({ yo, mundo, unico }) => {
    const { uuid } = await crearEstanteria(mundo, nombreNuevo(unico))
    const nombre = nombreNuevo(unico)
    return {
      hacer: async () => [
        await yo.put(`/stock/estanterias/${uuid}`, { nombre, capacidad: 10, activo: true }),
      ],
      quedoHecho: async () =>
        (await estanterias(mundo)).some((una) => una.uuid === uuid && una.nombre === nombre),
    }
  },
}
