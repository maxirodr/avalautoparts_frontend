import { z } from 'zod'
import { datos } from '../../../scripts/puerta/cliente.ts'
import type { Escenario, Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { administracion, trae } from './datos.ts'

const alta = z.object({ uuid: z.string(), razon_social: z.string() })
const conTramitadores = alta.extend({
  tramitadores: z.array(z.object({ uuid: z.string(), nombre: z.string() })).default([]),
})
const lista = z.array(alta)

/** Una compañía o un transporte nuevo, cargado por Administración para esta celda. */
async function nueva(mundo: Mundo, camino: string, unico: string, extra = {}) {
  const admin = await administracion(mundo)
  const razon_social = `Prueba ${unico}`
  return datos(await admin.post(camino, { razon_social, ...extra }), alta)
}
const leer = async (mundo: Mundo, camino: string) =>
  datos(await (await administracion(mundo)).get(camino), conTramitadores)
const buscar = async (mundo: Mundo, camino: string, razon: string) =>
  datos(await (await administracion(mundo)).get(`${camino}?buscar=${razon}&per_page=100`), lista)

const listar =
  (camino: string, extra = {}): Escenario =>
  async ({ yo, mundo, unico }) => {
    const { razon_social } = await nueva(mundo, camino, unico, extra)
    return {
      hacer: async () => [await yo.get(`${camino}?buscar=${razon_social}&per_page=100`)],
      trajo: trae(razon_social),
    }
  }
const crear =
  (camino: string, extra = {}): Escenario =>
  ({ yo, mundo, unico }) => {
    const razon_social = `Prueba ${unico}`
    return Promise.resolve({
      hacer: async () => [await yo.post(camino, { razon_social, ...extra })],
      quedoHecho: async () => (await buscar(mundo, camino, razon_social)).length === 1,
    })
  }
const corregir =
  (camino: string, extra = {}): Escenario =>
  async ({ yo, mundo, unico }) => {
    const { uuid } = await nueva(mundo, camino, unico, extra)
    const razon_social = `Corregida ${unico}`
    return {
      hacer: async () => [await yo.put(`${camino}/${uuid}`, { razon_social, ...extra })],
      quedoHecho: async () =>
        (await buscar(mundo, camino, razon_social)).some((una) => una.uuid === uuid),
    }
  }

const COMPANIAS = '/casos/companias'
const TRANSPORTES = '/casos/transportes'
const TERCERO = { propio: false }

export const companias: Escenarios = {
  'companias-index': listar(COMPANIAS),
  'companias-store': crear(COMPANIAS),
  'companias-update': corregir(COMPANIAS),
  'companias-show': async ({ yo, mundo, unico }) => {
    const { uuid, razon_social } = await nueva(mundo, COMPANIAS, unico)
    return { hacer: async () => [await yo.get(`${COMPANIAS}/${uuid}`)], trajo: trae(razon_social) }
  },
  'tramitadores-store': async ({ yo, mundo, unico }) => {
    const { uuid } = await nueva(mundo, COMPANIAS, unico)
    const tramitador = { nombre: `Tramitador ${unico}`, email: `t${unico}@e2e.test` }
    return {
      hacer: async () => [await yo.post(`${COMPANIAS}/${uuid}/tramitadores`, tramitador)],
      quedoHecho: async () =>
        (await leer(mundo, `${COMPANIAS}/${uuid}`)).tramitadores.some(
          ({ nombre }) => nombre === tramitador.nombre,
        ),
    }
  },
  'tramitadores-update': async ({ yo, mundo, unico }) => {
    const { uuid } = await nueva(mundo, COMPANIAS, unico)
    const admin = await administracion(mundo)
    const email = `t${unico}@e2e.test`
    const alta = { nombre: `Tramitador ${unico}`, email }
    datos(await admin.post(`${COMPANIAS}/${uuid}/tramitadores`, alta), z.unknown())
    const [tramitador] = (await leer(mundo, `${COMPANIAS}/${uuid}`)).tramitadores
    if (tramitador === undefined) throw new Error('El tramitador no quedó.')
    const nombre = `Corregido ${unico}`
    const camino = `${COMPANIAS}/${uuid}/tramitadores/${tramitador.uuid}`
    return {
      hacer: async () => [await yo.put(camino, { nombre, email })],
      quedoHecho: async () =>
        (await leer(mundo, `${COMPANIAS}/${uuid}`)).tramitadores.some((t) => t.nombre === nombre),
    }
  },
  'transportes-index': listar(TRANSPORTES, TERCERO),
  'transportes-store': crear(TRANSPORTES, TERCERO),
  'transportes-update': corregir(TRANSPORTES, TERCERO),
}
