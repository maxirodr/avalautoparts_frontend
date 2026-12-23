import { z } from 'zod'
import { datos, salioBien } from '../../../scripts/puerta/cliente.ts'
import type { Contexto, Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { conSucursales, otraSesion } from './datos.ts'

const YO = '/identidad/me'
const perfil = z.object({ sucursal: z.object({ uuid: z.string() }) })
// Lista pública de la pantalla de entrar: cada sucursal trae solo su identificador y su nombre.
const lista = z.object({ data: z.array(z.strictObject({ uuid: z.string(), nombre: z.string() })) })
const TODAS = ['Centro', 'Ruta', 'Parque Industrial']

export const sucursales: Escenarios = {
  'sucursales-ver': ({ yo }) =>
    Promise.resolve({
      hacer: async () => [await yo.get('/identidad/sucursales')],
      trajo: ([respuesta]) => {
        if (respuesta === undefined) return false
        const leida = lista.safeParse(JSON.parse(respuesta.texto))
        if (!leida.success) return false
        const nombres = leida.data.data.map(({ nombre }) => nombre)
        return TODAS.every((nombre) => nombres.includes(nombre))
      },
    }),
  'sucursal-cambiar': async (contexto) => {
    const { mundo } = contexto
    const cliente = await otraSesion(contexto)
    const limpiar = await conSucursales(contexto, TODAS)
    return { ...(await cambiarSucursal(cliente, mundo)), limpiar }
  },
  'sucursal-no-asignada': async (contexto) => {
    const { mundo } = contexto
    const cliente = await otraSesion(contexto)
    const actual = await cliente.get(YO)
    const nombre = await nombreDeSucursal(mundo, actual.texto)
    const limpiar = await conSucursales(contexto, [nombre])
    return { ...(await cambiarSucursal(cliente, mundo)), limpiar }
  },
}

/** La sucursal donde está parado; sin sesión, cualquiera. */
async function nombreDeSucursal(mundo: Mundo, texto: string): Promise<string> {
  const leido = z.object({ data: perfil }).safeParse(JSON.parse(texto))
  if (!leido.success) return 'Centro'
  const { uuid } = leido.data.data.sucursal
  for (const nombre of TODAS) {
    if ((await mundo.sucursal(nombre)) === uuid) return nombre
  }
  throw new Error('Está parado en una sucursal desconocida.')
}

/** Pasa a otra sucursal, distinta de la que tiene. */
async function cambiarSucursal(cliente: Contexto['yo'], mundo: Mundo) {
  const actual = await nombreDeSucursal(mundo, (await cliente.get(YO)).texto)
  const sucursal = await mundo.sucursal(actual === 'Ruta' ? 'Centro' : 'Ruta')
  return {
    hacer: async () => [await cliente.put('/identidad/sucursal', { sucursal })],
    quedoHecho: async () => {
      const respuesta = await cliente.get(YO)
      return salioBien(respuesta) && datos(respuesta, perfil).sucursal.uuid === sucursal
    },
  }
}
