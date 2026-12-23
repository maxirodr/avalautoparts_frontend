import { z } from 'zod'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import { como, subirFoto } from '../predio/datos.ts'
import { confirmaciones, ficha, piezaSugerida, sugeridasDe } from './datos.ts'

const fotosDe = (pieza: string) => `/stock/piezas/${pieza}/fotos`

export const sugeridas: Escenarios = {
  'sugeridas-ver': async ({ yo, mundo, unico }) => {
    const { caso, pieza } = await piezaSugerida(mundo, unico)
    return {
      hacer: async () => [
        await yo.get('/stock/piezas-sugeridas?per_page=100'),
        await yo.get(`/stock/vehiculos/${caso.uuid}/piezas-sugeridas`),
      ],
      trajo: ([, delVehiculo]) => delVehiculo?.texto.includes(pieza) === true,
    }
  },
  'sugeridas-confirmar': async ({ yo, mundo, unico }) => {
    const { caso, pieza } = await piezaSugerida(mundo, unico)
    return {
      hacer: async () => [
        await yo.post(confirmaciones(caso), { piezas: [{ uuid: pieza, resultado: 'confirmada' }] }),
      ],
      quedoHecho: async () =>
        (await ficha(mundo, pieza)).confirmacion === 'confirmada' &&
        !(await sugeridasDe(mundo, caso)).some(({ uuid }) => uuid === pieza),
    }
  },
  'sugeridas-confirmar-ya-revisada': async ({ yo, mundo, unico }) => {
    const { caso, pieza } = await piezaSugerida(mundo, unico)
    await como(
      mundo,
      'predio',
      (c) => c.post(confirmaciones(caso), { piezas: [{ uuid: pieza, resultado: 'confirmada' }] }),
      z.unknown(),
    )
    return {
      hacer: async () => [
        await yo.post(confirmaciones(caso), { piezas: [{ uuid: pieza, resultado: 'descartada' }] }),
      ],
      quedoHecho: async () => (await ficha(mundo, pieza)).confirmacion === 'descartada',
    }
  },
  'pieza-foto': async ({ yo, mundo, unico }) => {
    const { pieza } = await piezaSugerida(mundo, unico)
    return {
      hacer: async () => [await subirFoto(yo, fotosDe(pieza))],
      quedoHecho: async () => (await ficha(mundo, pieza)).fotos.length === 1,
    }
  },
  'pieza-cuarta-foto': async ({ yo, mundo, unico }) => {
    const { pieza } = await piezaSugerida(mundo, unico)
    for (let vez = 0; vez < 3; vez++) {
      await como(mundo, 'predio', (c) => subirFoto(c, fotosDe(pieza)), z.unknown())
    }
    return {
      hacer: async () => [await subirFoto(yo, fotosDe(pieza))],
      quedoHecho: async () => (await ficha(mundo, pieza)).fotos.length > 3,
    }
  },
}
