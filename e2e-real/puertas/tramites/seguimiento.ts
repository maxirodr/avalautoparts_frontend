import { z } from 'zod'
import { datos, salioBien, type Respuesta } from '../../../scripts/puerta/cliente.ts'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import {
  administracion,
  casoNuevo,
  ficha,
  leer,
  PIEZAS_SIMPLES,
  piezasPedidas,
  preparar,
  tramiteArmado,
  tramiteEnviado,
} from './datos.ts'

const trae =
  (dato: string) =>
  ([respuesta]: Respuesta[]): boolean =>
    respuesta !== undefined && salioBien(respuesta) && respuesta.texto.includes(dato)

const filasSchema = z.array(z.object({ uuid: z.string(), urgente: z.boolean() }))
const totalesSchema = z.object({ colas: z.record(z.string(), z.number()) })

const bandeja = (cola: string, dominio: string) =>
  `/tramites/bandeja?cola=${cola}&buscar=${dominio}&per_page=100`

/** Un 08 que se decidió desarmar: vuelve a la baja y espera que se elija el tipo de baja. */
export async function bajaPorDefinir(mundo: Mundo): Promise<string> {
  const caso = await casoNuevo(mundo, { tipo: 'formulario_08', variante08: 'recupero_robo' })
  // Lo decide Supervisión y dirección (casos08.decidir_desarme).
  const supervision = await mundo.como('supervision')
  const respuesta = await supervision.post(`/casos08/${caso.uuid}/vuelve-a-la-baja`, {
    motivo: 'Antieconómico en la prueba',
  })
  if (!salioBien(respuesta)) throw new Error(`El 08 no volvió a la baja: ${respuesta.codigo}`)
  return caso.uuid
}

const LISTADO = (dominio: string) => ({
  nombre: 'listado.csv',
  tipo: 'text/csv',
  contenido: Buffer.from(`Dominio;Fecha de fin\n${dominio};01/12/2026\n`),
})

export const seguimiento: Escenarios = {
  'bandeja-ver': async ({ yo, mundo }) => {
    const { caso, tramite } = await tramiteArmado(mundo)
    return {
      hacer: async () => [await yo.get(bandeja('por_enviar', caso.dominio))],
      trajo: trae(tramite),
    }
  },
  'bandeja-totales': async ({ yo, mundo }) => {
    await tramiteArmado(mundo)
    return {
      hacer: async () => [await yo.get('/tramites/bandeja/totales')],
      trajo: ([respuesta]) =>
        respuesta !== undefined &&
        salioBien(respuesta) &&
        (datos(respuesta, totalesSchema).colas.por_enviar ?? 0) > 0,
    }
  },
  'tramite-ver': async ({ yo, mundo }) => {
    const { caso, tramite } = await tramiteArmado(mundo)
    return { hacer: async () => [await yo.get(`/tramites/${tramite}`)], trajo: trae(caso.dominio) }
  },
  'tramite-del-caso': async ({ yo, mundo }) => {
    const { caso, tramite } = await tramiteArmado(mundo)
    return {
      hacer: async () => [await yo.get(`/tramites/casos/${caso.uuid}`)],
      trajo: trae(tramite),
    }
  },
  'piezas-posibles-ver': async ({ yo, mundo }) => {
    const { tramite } = await tramiteArmado(mundo)
    const [pieza = ''] = await piezasPedidas(mundo, ['0230'])
    return {
      hacer: async () => [await yo.get(`/tramites/${tramite}/piezas-posibles`)],
      trajo: trae(pieza),
    }
  },
  'reiterativos-ver': async ({ yo, mundo }) => {
    const { tramite } = await tramiteEnviado(mundo)
    await preparar(mundo, (a) => a.post(`/tramites/${tramite}/reenviado-por-fuera`))
    return {
      hacer: async () => [await yo.get('/tramites/reenvios?per_page=100')],
      trajo: trae(tramite),
    }
  },
  'pedido-urgente': async ({ yo, mundo }) => {
    const { caso } = await tramiteArmado(mundo)
    return {
      hacer: async () => [await yo.post('/tramites/pedidos-urgentes', { rp: caso.rp })],
      quedoHecho: async () =>
        (await leer(mundo, bandeja('por_enviar', caso.dominio), filasSchema)).some(
          (f) => f.urgente,
        ),
    }
  },
  'fecha-fin-un-caso': async ({ yo, mundo }) => {
    const { tramite } = await tramiteEnviado(mundo)
    return {
      hacer: async () => [await yo.put(`/tramites/${tramite}/fecha-fin`, { fecha: '2026-12-01' })],
      quedoHecho: async () => (await ficha(mundo, tramite)).fecha_fin_tramite === '2026-12-01',
    }
  },
  'fechas-fin-listado': async ({ yo, mundo }) => {
    const { caso, tramite } = await tramiteEnviado(mundo)
    return {
      hacer: async () => [
        await yo.subirFormulario('/tramites/fechas-fin', {}, LISTADO(caso.dominio)),
      ],
      quedoHecho: async () => (await ficha(mundo, tramite)).fecha_fin_tramite === '2026-12-01',
    }
  },
  'por-definir-ver': async ({ yo, mundo }) => {
    const caso = await bajaPorDefinir(mundo)
    return { hacer: async () => [await yo.get('/tramites/por-definir')], trajo: trae(caso) }
  },
  'por-definir-elegir': async ({ yo, mundo }) => {
    const caso = await bajaPorDefinir(mundo)
    const administra = await administracion(mundo)
    return {
      hacer: async () => [
        await yo.post(`/tramites/por-definir/${caso}`, { circuito: 'fisica_04d' }),
      ],
      quedoHecho: async () => salioBien(await administra.get(`/tramites/casos/${caso}`)),
    }
  },
  'piezas-que-se-piden': async ({ yo, mundo }) => {
    const [pieza = ''] = await piezasPedidas(mundo, PIEZAS_SIMPLES)
    return {
      hacer: async () => [await yo.get('/tramites/piezas-que-se-piden?tipo_vehiculo=auto')],
      trajo: trae(pieza),
    }
  },
}
