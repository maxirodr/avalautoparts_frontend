import { z } from 'zod'
import { datos } from '../../../scripts/puerta/cliente.ts'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import {
  administracion,
  leer,
  PIEZAS_SIMPLES,
  piezasPedidas,
  tramiteEnviado,
  type TramiteNuevo,
} from './datos.ts'
import { bloqueNuevo, planillaDelEnte, type Molde } from './planillaFicticia.ts'

const resumenesSchema = z.array(z.object({ uuid: z.string(), estado: z.string() }))
const planillaSchema = z.object({
  uuid: z.string(),
  estado: z.string(),
  totales: z.object({ cargados: z.number() }),
  renglones: z.array(
    z.object({
      fila: z.number(),
      numero: z.string().nullable(),
      grupo: z.string(),
      cargado: z.boolean(),
      pieza: z.object({ pieza_uuid: z.string() }).nullable(),
    }),
  ),
})

export const planillaDe = (mundo: Mundo, uuid: string) =>
  leer(mundo, `/tramites/planillas/${uuid}`, planillaSchema)

const planillasDe = (mundo: Mundo, tramite: string) =>
  leer(mundo, `/tramites/${tramite}/planillas`, resumenesSchema)

const archivoPara = ({ caso }: TramiteNuevo, molde: Molde) =>
  planillaDelEnte(molde, caso.dominio, bloqueNuevo(molde))

/** Un trámite mandado al ente con la planilla que devolvió, ya subida y leída. */
export async function conPlanilla(mundo: Mundo, molde: Molde = 'baja04d') {
  const nuevo = await tramiteEnviado(mundo, molde === 'ipv' ? { tipo: 'ipv' } : {})
  const subida = await (
    await administracion(mundo)
  ).subirFormulario(`/tramites/${nuevo.tramite}/planillas`, {}, archivoPara(nuevo, molde))
  return { ...nuevo, planilla: datos(subida, z.object({ uuid: z.string() })).uuid }
}

export const planillas: Escenarios = {
  'planilla-subir': async ({ yo, mundo }) => {
    const nuevo = await tramiteEnviado(mundo)
    return {
      hacer: async () => [
        await yo.subirFormulario(
          `/tramites/${nuevo.tramite}/planillas`,
          {},
          archivoPara(nuevo, 'baja04d'),
        ),
      ],
      quedoHecho: async () => (await planillasDe(mundo, nuevo.tramite)).length > 0,
    }
  },
  'planillas-ver': async ({ yo, mundo }) => {
    const { tramite, planilla } = await conPlanilla(mundo)
    return {
      hacer: async () => [await yo.get(`/tramites/${tramite}/planillas`)],
      trajo: ([respuesta]) => respuesta?.texto.includes(planilla) === true,
    }
  },
  'planilla-ver': async ({ yo, mundo }) => {
    const { tramite, planilla } = await conPlanilla(mundo)
    return {
      hacer: async () => [await yo.get(`/tramites/planillas/${planilla}`)],
      trajo: ([respuesta]) => respuesta?.texto.includes(tramite) === true,
    }
  },
  'planilla-corregir-renglones': async ({ yo, mundo }) => {
    const { planilla } = await conPlanilla(mundo)
    const leida = await planillaDe(mundo, planilla)
    const renglon = leida.renglones.find((r) => !r.cargado)
    const piezas = await piezasPedidas(mundo, PIEZAS_SIMPLES)
    const elegida = piezas.find((uuid) => uuid !== renglon?.pieza?.pieza_uuid)
    if (renglon === undefined || elegida === undefined) {
      throw new Error('La planilla de prueba no dejó ningún renglón para corregir.')
    }
    const fila = { fila: renglon.fila, pieza_uuid: elegida }
    return {
      hacer: async () => [
        await yo.put(`/tramites/planillas/${planilla}/renglones`, { filas: [fila] }),
      ],
      quedoHecho: async () =>
        (await planillaDe(mundo, planilla)).renglones.some(
          (r) => r.fila === fila.fila && r.pieza?.pieza_uuid === fila.pieza_uuid,
        ),
    }
  },
  'planilla-cargar': async ({ yo, mundo }) => {
    const { planilla } = await conPlanilla(mundo)
    return {
      hacer: async () => [
        await yo.post(`/tramites/planillas/${planilla}/cargar`, { confirmar: true }),
      ],
      quedoHecho: async () => (await planillaDe(mundo, planilla)).totales.cargados > 0,
    }
  },
}
