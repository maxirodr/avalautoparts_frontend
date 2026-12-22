import { z } from 'zod'
import type { Respuesta } from '../../../scripts/puerta/cliente.ts'
import type { Contexto, Escenarios } from '../../../scripts/puerta/escenario.ts'
import { como, lista } from '../predio/datos.ts'
import { RP_EN_STOCK } from './datos.ts'

const enElMostrador = z.object({ uuid: z.string(), rp: z.number().nullable() })
const BUSQUEDA = `/stock/mostrador?rp=${RP_EN_STOCK}`

/** Nadie ve precios en la Entrega 1: la clave no viene en la respuesta. */
const sinPrecios = (respuestas: Respuesta[]) =>
  Promise.resolve(
    respuestas.some(({ texto }) => texto.includes('"precio')) ? 'la respuesta trae precios' : null,
  )

export const mostrador: Escenarios = {
  'mostrador-buscar': ({ yo }: Contexto) =>
    Promise.resolve({
      hacer: async () => [await yo.get(BUSQUEDA), await yo.get('/stock/mostrador/opciones')],
      trajo: ([piezas]) => {
        const encontradas = lista(piezas, enElMostrador)
        return encontradas.length > 0 && encontradas.every(({ rp }) => rp === RP_EN_STOCK)
      },
      ademas: sinPrecios,
    }),
  'pieza-ficha': async ({ yo, mundo }) => {
    const [pieza] = await como(mundo, 'vendedor', (c) => c.get(BUSQUEDA), z.array(enElMostrador))
    if (pieza === undefined) throw new Error(`El RP ${RP_EN_STOCK} no tiene piezas en el stock.`)
    return {
      hacer: async () => [await yo.get(`/stock/piezas/${pieza.uuid}`)],
      trajo: ([respuesta]) => respuesta?.texto.includes(pieza.uuid) === true,
      ademas: sinPrecios,
    }
  },
}
