import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import { como } from '../predio/datos.ts'
import { piezaSugerida } from './datos.ts'
import { crearEstanteria, nombreNuevo, unDeposito } from './depositos.ts'
import { enElLote, piezaEnDeposito, vehiculoRecibido } from './vehiculos.ts'

const opcionesDeAlta = z.object({
  caso_uuid: z.string(),
  piezas: z.array(
    z.object({ uuid: z.string(), con_documentacion: z.boolean(), en_stock: z.number() }),
  ),
})

export const deposito: Escenarios = {
  'deposito-ver': async ({ yo, mundo, unico }) => {
    const { caso, pieza, deposito: lugar } = await piezaEnDeposito(mundo, unico)
    return {
      hacer: async () => [
        await yo.get('/stock/deposito/sueltas?per_page=100'),
        await yo.get(`/stock/deposito/lote?rp=${String(caso.rp)}`),
        await yo.get(`/stock/deposito/${lugar}/por-ubicar?per_page=100`),
      ],
      trajo: ([, lote]) => lote?.texto.includes(pieza) === true,
    }
  },
  'deposito-recibir': async ({ yo, mundo, unico }) => {
    const { caso, pieza } = await piezaSugerida(mundo, unico)
    const lugar = await unDeposito(mundo)
    return {
      hacer: async () => [
        await yo.post(`/stock/deposito/${lugar}/recepciones`, { piezas: [pieza] }),
      ],
      quedoHecho: async () => (await enElLote(mundo, caso.rp, pieza))?.recibida === true,
    }
  },
  'pieza-ubicar': async ({ yo, mundo, unico }) => {
    const { caso, pieza } = await piezaEnDeposito(mundo, unico)
    const estanteria = await crearEstanteria(mundo, nombreNuevo(unico))
    return {
      hacer: async () => [
        await yo.post(`/stock/piezas/${pieza}/ubicacion`, {
          estanteria: estanteria.uuid,
          estado_conservacion: 'bueno',
          observacion: null,
        }),
      ],
      quedoHecho: async () =>
        (await enElLote(mundo, caso.rp, pieza))?.situacion === 'en_estanteria',
    }
  },
  'alta-opciones': async ({ yo, mundo, unico }) => {
    const caso = await vehiculoRecibido(mundo, unico)
    return {
      hacer: async () => [await yo.get(`/stock/deposito/alta/opciones?rp=${String(caso.rp)}`)],
      trajo: ([respuesta]) => respuesta?.texto.includes(caso.uuid) === true,
    }
  },
  'alta-pieza': async ({ yo, mundo, unico }) => {
    const caso = await vehiculoRecibido(mundo, unico)
    const lugar = await unDeposito(mundo)
    const opciones = await como(
      mundo,
      'deposito',
      (c) => c.get(`/stock/deposito/alta/opciones?rp=${String(caso.rp)}`),
      opcionesDeAlta,
    )
    const libre = opciones.piezas.find((una) => !una.con_documentacion && una.en_stock === 0)
    if (libre === undefined) throw new Error('El catálogo no trae una pieza sin documentación.')
    const uuid = randomUUID()
    const sesion = await mundo.como('vendedor')
    return {
      hacer: async () => [
        await yo.post(`/stock/deposito/${lugar}/piezas`, {
          uuid,
          rp: caso.rp,
          pieza_catalogo: libre.uuid,
          estado_conservacion: 'bueno',
          observacion: `Alta ${unico}`,
          estanteria: null,
        }),
      ],
      quedoHecho: async () => (await sesion.get(`/stock/piezas/${uuid}`)).codigo === 200,
    }
  },
}
