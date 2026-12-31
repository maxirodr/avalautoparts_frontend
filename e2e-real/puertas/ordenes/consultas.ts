import { randomUUID } from 'node:crypto'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import { salioBien } from '../../../scripts/puerta/cliente.ts'
import { consulta, consultaNueva, pedidoDeConsulta, vehiculoRecibido } from './datos.ts'

const hilo = (uuid: string) => `/ordenes/consultas/${uuid}`

export const consultas: Escenarios = {
  'consulta-crear': async ({ yo, mundo, unico }) => {
    const vehiculo = await vehiculoRecibido(mundo, unico)
    const pedido = pedidoDeConsulta(vehiculo, `¿La tenés? ${unico}`)
    const supervision = await mundo.como('supervision')
    return {
      hacer: async () => [await yo.post('/ordenes/consultas', pedido)],
      quedoHecho: async () => salioBien(await supervision.get(hilo(pedido.uuid))),
    }
  },
  'consultas-ver': async ({ yo, mundo, unico }) => {
    const { uuid, texto } = await consultaNueva(mundo, unico)
    return {
      hacer: async () => [
        await yo.get('/ordenes/consultas?per_page=100'),
        await yo.get(hilo(uuid)),
      ],
      trajo: ([lista, una]) =>
        lista?.texto.includes(uuid) === true && una?.texto.includes(texto) === true,
    }
  },
  'consulta-responder': async ({ yo, mundo, unico }) => {
    const { uuid } = await consultaNueva(mundo, unico)
    const texto = `Respuesta ${unico} ${randomUUID().slice(0, 6)}`
    return {
      hacer: async () => [await yo.post(`${hilo(uuid)}/mensajes`, { texto })],
      quedoHecho: async () =>
        ((await consulta(mundo, uuid)).mensajes ?? []).some((mensaje) => mensaje.texto === texto),
    }
  },
  'consulta-cerrar': async ({ yo, mundo, unico }) => {
    const { uuid } = await consultaNueva(mundo, unico)
    return {
      hacer: async () => [await yo.post(`${hilo(uuid)}/cerrar`)],
      quedoHecho: async () => (await consulta(mundo, uuid)).estado === 'cerrada',
    }
  },
  'consulta-confirmar-pieza': async ({ yo, mundo, unico }) => {
    const { uuid, vehiculo } = await consultaNueva(mundo, unico)
    const confirmar = (id: string) => yo.post(`${hilo(id)}/confirmar-pieza`)
    return {
      hacer: async () => [await confirmar(uuid)],
      quedoHecho: async () => !(await consulta(mundo, uuid)).pieza.a_confirmar,
      oculto: {
        id: uuid,
        con: async (id) => [await confirmar(id)],
        foto: () =>
          mundo.enLaBase('select * from piezas where uuid = ?', [vehiculo.exterior.uuid]) +
          mundo.enLaBase('select * from consultas_buscador where uuid = ?', [uuid]),
      },
    }
  },
}
