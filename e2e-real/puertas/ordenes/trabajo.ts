import { randomUUID } from 'node:crypto'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import { existeLaOrden, orden, ordenNueva, personasQueDesarman, vehiculoRecibido } from './datos.ts'

export const trabajo: Escenarios = {
  'trabajo-ver': async ({ yo, mundo, unico }) => {
    const { orden: pedida } = await ordenNueva(mundo, unico)
    return {
      hacer: async () => [await yo.get('/ordenes/trabajo-del-dia')],
      trajo: ([respuesta]) => respuesta?.texto.includes(pedida.uuid) === true,
    }
  },
  'pedido-opciones': async ({ yo, mundo, unico }) => {
    const vehiculo = await vehiculoRecibido(mundo, unico)
    return {
      hacer: async () => [await yo.get(`/ordenes/pedido/opciones?caso_uuid=${vehiculo.caso.uuid}`)],
      trajo: ([respuesta]) => respuesta?.texto.includes(vehiculo.exterior.uuid) === true,
    }
  },
  'orden-crear': async ({ yo, mundo, unico }) => {
    const vehiculo = await vehiculoRecibido(mundo, unico)
    const uuid = randomUUID()
    return {
      hacer: async () => [await yo.post('/ordenes', { uuid, pieza_uuid: vehiculo.exterior.uuid })],
      quedoHecho: () => existeLaOrden(mundo, uuid),
    }
  },
  'ordenes-ver': async ({ yo, mundo, unico }) => {
    const { orden: pedida, vehiculo } = await ordenNueva(mundo, unico)
    return {
      hacer: async () => [
        await yo.get(`/ordenes?caso_uuid=${vehiculo.caso.uuid}`),
        await yo.get(`/ordenes/${pedida.uuid}`),
      ],
      trajo: (respuestas) => respuestas.every(({ texto }) => texto.includes(pedida.uuid)),
    }
  },
  'orden-tomar': async ({ yo, mundo, unico }) => {
    const { orden: pedida } = await ordenNueva(mundo, unico)
    return {
      hacer: async () => [await yo.post(`/ordenes/${pedida.uuid}/tomar`)],
      quedoHecho: async () => (await orden(mundo, pedida.uuid)).estado === 'en_desarme',
    }
  },
  // La marca lista y la rechaza quien la tomó: la toma el mismo usuario, si puede.
  'orden-lista': async ({ yo, mundo, unico }) => {
    const { orden: pedida } = await ordenNueva(mundo, unico)
    await yo.post(`/ordenes/${pedida.uuid}/tomar`)
    return {
      hacer: async () => [await yo.post(`/ordenes/${pedida.uuid}/lista`)],
      quedoHecho: async () => (await orden(mundo, pedida.uuid)).estado === 'lista',
    }
  },
  'orden-rechazar': async ({ yo, mundo, unico }) => {
    const { orden: pedida } = await ordenNueva(mundo, unico)
    await yo.post(`/ordenes/${pedida.uuid}/tomar`)
    return {
      hacer: async () => [await yo.post(`/ordenes/${pedida.uuid}/rechazar`, { motivo: 'no_era' })],
      quedoHecho: async () => (await orden(mundo, pedida.uuid)).estado === 'rechazada',
    }
  },
  'orden-reasignar': async ({ yo, mundo, unico }) => {
    const { orden: pedida } = await ordenNueva(mundo, unico)
    const [persona] = await personasQueDesarman(mundo)
    if (persona === undefined) throw new Error('No hay nadie que tome órdenes.')
    return {
      hacer: async () => [
        await yo.get('/ordenes/personas-que-desarman'),
        await yo.post(`/ordenes/${pedida.uuid}/reasignar`, { persona_uuid: persona.uuid }),
      ],
      quedoHecho: async () => (await orden(mundo, pedida.uuid)).dirigida_a?.uuid === persona.uuid,
    }
  },
}
