import { z } from 'zod'
import { datos } from '../../../scripts/puerta/cliente.ts'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import { administracion, casoNuevo, dominioDe, leerCaso, trae } from './datos.ts'

const manuales = z.object({ movimientos_manuales: z.array(z.string()) })
const motivo = (unico: string) => ({ motivo: `Prueba de la puerta ${unico}` })

export const excepciones: Escenarios = {
  'movimientos-store': async ({ yo, mundo, unico }) => {
    const uuid = await casoNuevo(mundo, unico)
    const admin = await administracion(mundo)
    const [tipo] = datos(await admin.get('/casos/opciones'), manuales).movimientos_manuales
    if (tipo === undefined) throw new Error('No hay movimientos que se registren a mano.')
    const registrados = async () =>
      (await leerCaso(mundo, uuid)).movimientos.filter((uno) => uno.tipo.valor === tipo).length
    const antes = await registrados()
    return {
      hacer: async () => [await yo.post(`/casos/${uuid}/movimientos`, { tipo })],
      quedoHecho: async () => (await registrados()) > antes,
    }
  },
  'complicado-store': async ({ yo, mundo, unico }) => {
    const uuid = await casoNuevo(mundo, unico)
    return {
      hacer: async () => [await yo.post(`/casos/${uuid}/complicado`, motivo(unico))],
      quedoHecho: async () => (await leerCaso(mundo, uuid)).complicado,
    }
  },
  'complicado-destroy': async ({ yo, mundo, unico }) => {
    const uuid = await casoNuevo(mundo, unico)
    const supervision = await mundo.como('supervision')
    datos(await supervision.post(`/casos/${uuid}/complicado`, motivo(unico)), z.unknown())
    return {
      hacer: async () => [await yo.borrar(`/casos/${uuid}/complicado`, motivo(unico))],
      quedoHecho: async () => !(await leerCaso(mundo, uuid)).complicado,
    }
  },
  'anulacion-store': async ({ yo, mundo, unico }) => {
    const uuid = await casoNuevo(mundo, unico)
    return {
      hacer: async () => [await yo.post(`/casos/${uuid}/anulacion`, motivo(unico))],
      quedoHecho: async () => ((await leerCaso(mundo, uuid)).anulacion ?? null) !== null,
    }
  },
  avisos: async ({ yo, mundo, unico }) => {
    const uuid = await casoNuevo(mundo, unico)
    return {
      hacer: async () => [await yo.get(`/casos/${uuid}/avisos`)],
      trajo: trae('"data"'),
    }
  },
  exportar: async ({ yo, mundo, unico }) => {
    await casoNuevo(mundo, unico)
    const dominio = dominioDe(unico)
    return {
      hacer: async () => [await yo.get(`/casos/exportar?buscar=${dominio}`)],
      trajo: ([respuesta]) => respuesta?.tipo.includes('spreadsheetml') === true,
    }
  },
}
