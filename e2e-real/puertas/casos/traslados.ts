import { z } from 'zod'
import { datos } from '../../../scripts/puerta/cliente.ts'
import type { Escenario, Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import {
  administracion,
  casoNuevo,
  dominioDe,
  dosLugares,
  leerCaso,
  trae,
  trasladoPedido,
  unTransporte,
} from './datos.ts'

const batea = z.object({
  uuid: z.string(),
  numero: z.number(),
  estado: z.string(),
  comentario: z.string().nullable(),
  cot: z.string().nullable(),
})
const traslado = z.object({
  uuid: z.string(),
  tramos: z.array(
    z.object({
      uuid: z.string(),
      salida_at: z.string().nullable(),
      llegada_at: z.string().nullable(),
      cancelado_at: z.string().nullable(),
      chofer: z.string().nullable(),
    }),
  ),
})

type Tramo = z.infer<typeof traslado>['tramos'][number]
const cuandoSe = (tramo: Tramo, paso: string) =>
  ({ salida: tramo.salida_at, llegada: tramo.llegada_at, cancelar: tramo.cancelado_at })[paso]

const leerBatea = async (mundo: Mundo, uuid: string) =>
  datos(await (await administracion(mundo)).get(`/casos/bateas/${uuid}`), batea)
const leerTraslado = async (mundo: Mundo, uuid: string) =>
  datos(await (await administracion(mundo)).get(`/casos/traslados/${uuid}`), traslado)

/** Una batea armada por Administración con dos vehículos nuevos. */
async function bateaArmada(mundo: Mundo, unico: string) {
  const casos = [await casoNuevo(mundo, `${unico}a`), await casoNuevo(mundo, `${unico}b`)]
  const [origen, destino] = await dosLugares(mundo)
  const armada = {
    casos,
    origen,
    destino,
    grua_propia: false,
    transporte: await unTransporte(mundo),
  }
  const admin = await administracion(mundo)
  return { ...datos(await admin.post('/casos/bateas', armada), batea), casos, origen, destino }
}

const moverBatea =
  (paso: 'salida' | 'llegada' | 'cancelar', estado: string): Escenario =>
  async ({ yo, mundo, unico }) => {
    const { uuid } = await bateaArmada(mundo, unico)
    if (paso === 'llegada') {
      datos(await (await administracion(mundo)).post(`/casos/bateas/${uuid}/salida`), z.unknown())
    }
    return {
      hacer: async () => [await yo.post(`/casos/bateas/${uuid}/${paso}`)],
      quedoHecho: async () => (await leerBatea(mundo, uuid)).estado === estado,
    }
  }

const moverTramo =
  (paso: 'salida' | 'llegada' | 'cancelar'): Escenario =>
  async ({ yo, mundo, unico }) => {
    const caso = await casoNuevo(mundo, unico)
    const { traslado: uuid, tramo } = await trasladoPedido(mundo, caso)
    if (paso === 'llegada') {
      datos(await (await administracion(mundo)).post(`/casos/tramos/${tramo}/salida`), z.unknown())
    }
    return {
      hacer: async () => [await yo.post(`/casos/tramos/${tramo}/${paso}`)],
      quedoHecho: async () =>
        (await leerTraslado(mundo, uuid)).tramos.some(
          (uno) => uno.uuid === tramo && cuandoSe(uno, paso) !== null,
        ),
    }
  }

export const traslados: Escenarios = {
  'traslados-store': async ({ yo, mundo, unico }) => {
    const caso = await casoNuevo(mundo, unico)
    const [origen, destino] = await dosLugares(mundo)
    return {
      hacer: async () => [
        await yo.post(`/casos/${caso}/traslados`, { origen, destino, grua_propia: true }),
      ],
      quedoHecho: async () => (await leerCaso(mundo, caso)).traslados.length === 1,
    }
  },
  'traslados-index': async ({ yo, mundo, unico }) => {
    const { traslado: uuid } = await trasladoPedido(mundo, await casoNuevo(mundo, unico))
    return { hacer: async () => [await yo.get('/casos/traslados?per_page=100')], trajo: trae(uuid) }
  },
  'traslados-show': async ({ yo, mundo, unico }) => {
    const { traslado: uuid } = await trasladoPedido(mundo, await casoNuevo(mundo, unico))
    return { hacer: async () => [await yo.get(`/casos/traslados/${uuid}`)], trajo: trae(uuid) }
  },
  'traslados-tramos-store': async ({ yo, mundo, unico }) => {
    const caso = await casoNuevo(mundo, unico)
    const { traslado: uuid, tramo, destino } = await trasladoPedido(mundo, caso, true)
    const admin = await administracion(mundo)
    for (const paso of ['salida', 'llegada']) {
      datos(await admin.post(`/casos/tramos/${tramo}/${paso}`), z.unknown())
    }
    const otro = { destino, grua_propia: true }
    return {
      hacer: async () => [await yo.post(`/casos/traslados/${uuid}/tramos`, otro)],
      quedoHecho: async () => (await leerTraslado(mundo, uuid)).tramos.length === 2,
    }
  },
  'tramos-update': async ({ yo, mundo, unico }) => {
    const caso = await casoNuevo(mundo, unico)
    const { traslado: uuid, tramo, destino } = await trasladoPedido(mundo, caso)
    const chofer = `Chofer ${unico}`.slice(0, 80)
    return {
      hacer: async () => [
        await yo.put(`/casos/tramos/${tramo}`, { destino, grua_propia: true, chofer }),
      ],
      quedoHecho: async () =>
        (await leerTraslado(mundo, uuid)).tramos.some((uno) => uno.chofer === chofer),
    }
  },
  'tramos-salida': moverTramo('salida'),
  'tramos-llegada': moverTramo('llegada'),
  'tramos-cancelar': moverTramo('cancelar'),
  'bateas-index': async ({ yo, mundo, unico }) => {
    const { uuid } = await bateaArmada(mundo, unico)
    return { hacer: async () => [await yo.get('/casos/bateas?per_page=100')], trajo: trae(uuid) }
  },
  'bateas-show': async ({ yo, mundo, unico }) => {
    const { uuid } = await bateaArmada(mundo, unico)
    return { hacer: async () => [await yo.get(`/casos/bateas/${uuid}`)], trajo: trae(uuid) }
  },
  'bateas-store': async ({ yo, mundo, unico }) => {
    const casos = [await casoNuevo(mundo, unico)]
    const [origen, destino] = await dosLugares(mundo)
    const armada = {
      casos,
      origen,
      destino,
      grua_propia: false,
      transporte: await unTransporte(mundo),
    }
    return {
      hacer: async () => [await yo.post('/casos/bateas', armada)],
      quedoHecho: async () => (await leerCaso(mundo, casos[0] ?? '')).traslados.length === 1,
    }
  },
  'bateas-update': async ({ yo, mundo, unico }) => {
    const armada = await bateaArmada(mundo, unico)
    const cot = `COT${unico}`.slice(0, 40)
    const { casos, origen, destino } = armada
    const transporte = await unTransporte(mundo)
    return {
      hacer: async () => [
        await yo.put(`/casos/bateas/${armada.uuid}`, {
          casos,
          origen,
          destino,
          grua_propia: false,
          transporte,
          cot,
        }),
      ],
      quedoHecho: async () => (await leerBatea(mundo, armada.uuid)).cot === cot,
    }
  },
  'bateas-salida': moverBatea('salida', 'en_viaje'),
  'bateas-llegada': moverBatea('llegada', 'terminada'),
  'bateas-cancelar': moverBatea('cancelar', 'cancelada'),
  'logistica-vehiculos': async ({ yo, mundo, unico }) => {
    const caso = await casoNuevo(mundo, unico)
    await trasladoPedido(mundo, caso)
    return {
      hacer: async () => [
        await yo.get(`/casos/logistica/vehiculos?buscar=${dominioDe(unico)}`),
        await yo.get('/casos/logistica/lugares-libres'),
      ],
      trajo: trae(caso),
    }
  },
}
