import { crc32, deflateSync } from 'node:zlib'
import { z } from 'zod'
import type { Cliente } from '../../../scripts/puerta/cliente.ts'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import { como, subirFoto } from '../predio/datos.ts'
import { confirmaciones, ficha, piezaSugerida, sugeridasDe } from './datos.ts'

const fotosDe = (pieza: string) => `/stock/piezas/${pieza}/fotos`

/**
 * Una foto lisa de otro color cada vez. La misma foto dos veces es una sola: el almacén la
 * reconoce por su contenido y no suma otra.
 */
function fotoDistinta(vez: number): Blob {
  const bloque = (tipo: string, datos: Buffer) => {
    const cuerpo = Buffer.concat([Buffer.from(tipo, 'ascii'), datos])
    const largo = Buffer.alloc(4)
    largo.writeUInt32BE(datos.length)
    const control = Buffer.alloc(4)
    control.writeUInt32BE(crc32(cuerpo))
    return Buffer.concat([largo, cuerpo, control])
  }
  const lado = 16
  const cabecera = Buffer.alloc(13)
  cabecera.writeUInt32BE(lado, 0)
  cabecera.writeUInt32BE(lado, 4)
  cabecera.set([8, 2, 0, 0, 0], 8)
  const fila = Buffer.from([0, ...Array.from({ length: lado }, () => [vez * 60, 120, 200]).flat()])
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloque('IHDR', cabecera),
    bloque('IDAT', deflateSync(Buffer.concat(Array.from({ length: lado }, () => fila)))),
    bloque('IEND', Buffer.alloc(0)),
  ])
  return new Blob([png], { type: 'image/png' })
}

const subirFotoDistinta = (cliente: Cliente, camino: string, vez: number) =>
  cliente.subir(camino, 'foto', fotoDistinta(vez), `foto-${String(vez)}.png`)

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
      await como(mundo, 'predio', (c) => subirFotoDistinta(c, fotosDe(pieza), vez), z.unknown())
    }
    if ((await ficha(mundo, pieza)).fotos.length !== 3)
      throw new Error('la pieza no quedó con tres fotos')
    return {
      hacer: async () => [await subirFotoDistinta(yo, fotosDe(pieza), 3)],
      quedoHecho: async () => (await ficha(mundo, pieza)).fotos.length > 3,
    }
  },
}
