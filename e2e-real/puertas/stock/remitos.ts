import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { como } from '../predio/datos.ts'
import { piezaEnDeposito } from './vehiculos.ts'

const remitoSchema = z.object({
  uuid: z.string(),
  estado: z.string(),
  lineas: z.array(z.object({ pieza_uuid: z.string() })),
})
const lugares = z.object({
  ubicaciones: z.array(z.object({ uuid: z.string(), nombre: z.string() })),
})

/** Adónde va: la sucursal donde trabaja quien recibe en la puerta. */
const DESTINO = 'Ruta'

async function destino(mundo: Mundo, origen: string): Promise<string> {
  const { ubicaciones } = await como(
    mundo,
    'deposito',
    (c) => c.get('/stock/remitos/opciones'),
    lugares,
  )
  const uno =
    ubicaciones.find(({ nombre, uuid }) => nombre === DESTINO && uuid !== origen) ??
    ubicaciones.find(({ uuid }) => uuid !== origen)
  if (uno === undefined) throw new Error('No hay un segundo lugar adonde mandar piezas.')
  return uno.uuid
}

/** Un remito en preparación con una pieza del depósito de la puerta. */
export async function remitoArmado(mundo: Mundo, unico: string) {
  const { caso, pieza, deposito: origen } = await piezaEnDeposito(mundo, unico)
  const cuerpo = {
    uuid: randomUUID(),
    origen,
    destino: await destino(mundo, origen),
    piezas: [pieza],
  }
  await como(mundo, 'deposito', (c) => c.post('/stock/remitos', cuerpo), z.unknown())
  return { uuid: cuerpo.uuid, pieza, caso, origen }
}

export async function remitoDespachado(mundo: Mundo, unico: string) {
  const remito = await remitoArmado(mundo, unico)
  await como(
    mundo,
    'deposito',
    (c) => c.post(`/stock/remitos/${remito.uuid}/despacho`),
    z.unknown(),
  )
  return remito
}

const elRemito = async (mundo: Mundo, uuid: string) => {
  const respuesta = await (await mundo.como('deposito')).get(`/stock/remitos/${uuid}`)
  if (respuesta.codigo === 404) return null
  const cuerpo: unknown = JSON.parse(respuesta.texto)
  return z.object({ data: remitoSchema }).parse(cuerpo).data
}

export const remitos: Escenarios = {
  'remitos-ver': async ({ yo, mundo, unico }) => {
    const { uuid } = await remitoArmado(mundo, unico)
    return {
      hacer: async () => [
        await yo.get('/stock/remitos?per_page=100'),
        await yo.get('/stock/remitos/opciones'),
        await yo.get(`/stock/remitos/${uuid}`),
      ],
      trajo: ([, , remito]) => remito?.texto.includes(uuid) === true,
    }
  },
  'remito-piezas-para-mover': async ({ yo, mundo, unico }) => {
    const { caso, pieza, deposito: origen } = await piezaEnDeposito(mundo, unico)
    return {
      hacer: async () => [
        await yo.get(`/stock/remitos/piezas-para-mover?origen=${origen}&rp=${String(caso.rp)}`),
      ],
      trajo: ([respuesta]) => respuesta?.texto.includes(pieza) === true,
    }
  },
  'remito-armar': async ({ yo, mundo, unico }) => {
    const { pieza, deposito: origen } = await piezaEnDeposito(mundo, unico)
    const cuerpo = {
      uuid: randomUUID(),
      origen,
      destino: await destino(mundo, origen),
      piezas: [pieza],
    }
    return {
      hacer: async () => [await yo.post('/stock/remitos', cuerpo)],
      quedoHecho: async () => (await elRemito(mundo, cuerpo.uuid)) !== null,
    }
  },
  'remito-cambiar-piezas': async ({ yo, mundo, unico }) => {
    const { uuid, pieza } = await remitoArmado(mundo, unico)
    const otra = await piezaEnDeposito(mundo, `${unico}b`)
    return {
      hacer: async () => [
        await yo.put(`/stock/remitos/${uuid}/piezas`, { piezas: [pieza, otra.pieza] }),
      ],
      quedoHecho: async () => (await elRemito(mundo, uuid))?.lineas.length === 2,
    }
  },
  'remito-descartar': async ({ yo, mundo, unico }) => {
    const { uuid } = await remitoArmado(mundo, unico)
    return {
      hacer: async () => [await yo.borrar(`/stock/remitos/${uuid}`)],
      quedoHecho: async () => (await elRemito(mundo, uuid)) === null,
    }
  },
  'remito-despachar': async ({ yo, mundo, unico }) => {
    const { uuid } = await remitoArmado(mundo, unico)
    return {
      hacer: async () => [await yo.post(`/stock/remitos/${uuid}/despacho`)],
      quedoHecho: async () => (await elRemito(mundo, uuid))?.estado === 'despachado',
    }
  },
  'remito-recibir': async ({ yo, mundo, unico }) => {
    const { uuid, pieza } = await remitoDespachado(mundo, unico)
    return {
      hacer: async () => [
        await yo.post(`/stock/remitos/${uuid}/recepcion`, { lineas: [{ pieza, llego: true }] }),
      ],
      quedoHecho: async () => (await elRemito(mundo, uuid))?.estado === 'recibido',
    }
  },
}
