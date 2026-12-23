import { z } from 'zod'
import { datos } from '../../../scripts/puerta/cliente.ts'
import type { Escenario, Escenarios } from '../../../scripts/puerta/escenario.ts'
import { casoNuevo, estaEn, lista, PREDIO, recibido, sectores } from './datos.ts'
import { mover, traeLaRecepcion, traeLosPorIdentificar } from './recepcion.ts'

const conUuid = z.object({ uuid: z.string() })

/** Busca un vehículo recién cargado y lo tiene que traer. */
const buscar =
  (camino: (rp: number) => string): Escenario =>
  async ({ yo, mundo, unico }) => {
    const caso = await casoNuevo(mundo, unico)
    return {
      hacer: async () => [await yo.get(camino(caso.rp))],
      trajo: ([respuesta]) => lista(respuesta, conUuid).some(({ uuid }) => uuid === caso.uuid),
    }
  }

const piezasDe =
  (tipo: 'ipv' | 'formulario_08'): Escenario =>
  async ({ yo, mundo, unico }) => {
    const caso = await casoNuevo(mundo, unico, tipo)
    return {
      hacer: async () => [await yo.get(`/predio/vehiculos/${caso.uuid}/piezas`)],
      trajo: ([respuesta]) => lista(respuesta, conUuid).length > 0,
    }
  }

const predioLibre = z.object({
  nombre: z.string(),
  sectores: z.array(conUuid),
})
const predioOcupado = z.object({
  nombre: z.string(),
  zonas: z.array(z.object({ sectores: z.array(conUuid) })),
})
const ocupacion = z.object({ predios: z.array(predioOcupado) })

export const lugares: Escenarios = {
  'vehiculo-buscar': buscar((rp) => `/predio/vehiculos?buscar=${rp}`),
  'vehiculos-esperados': buscar(() => '/predio/vehiculos-esperados'),
  'vehiculo-piezas': piezasDe('ipv'),
  'vehiculo-piezas-08': piezasDe('formulario_08'),
  'vehiculo-mover': mover('otro'),
  'vehiculo-mover-sector-lleno': mover('lleno'),
  'lugares-libres': async ({ yo, mundo }) => {
    const { libre } = await sectores(mundo)
    return {
      hacer: async () => [await yo.get('/predio/lugares-libres')],
      trajo: ([respuesta]) =>
        lista(respuesta, predioLibre).some(
          ({ nombre, sectores: suyos }) =>
            nombre === PREDIO && suyos.some(({ uuid }) => uuid === libre),
        ),
    }
  },
  'ocupacion-ver': async ({ yo, mundo }) => {
    const { libre } = await sectores(mundo)
    return {
      hacer: async () => [await yo.get('/predio/ocupacion')],
      trajo: ([respuesta]) =>
        respuesta !== undefined &&
        datos(respuesta, ocupacion).predios.some(({ zonas }) =>
          zonas.some(({ sectores: suyos }) => suyos.some(({ uuid }) => uuid === libre)),
        ),
    }
  },
  'sector-vehiculos-ver': async ({ yo, mundo, unico }) => {
    const caso = await casoNuevo(mundo, unico)
    const { libre } = await sectores(mundo)
    await recibido(mundo, caso, libre)
    if (!(await estaEn(mundo, libre, caso))) throw new Error('El vehículo no quedó en su sector.')
    return {
      hacer: async () => [await yo.get(`/predio/sectores/${libre}/vehiculos`)],
      trajo: ([respuesta]) => lista(respuesta, conUuid).some(({ uuid }) => uuid === caso.uuid),
    }
  },
  'recepciones-del-dia': traeLaRecepcion,
  'recepciones-por-identificar': traeLosPorIdentificar,
}
