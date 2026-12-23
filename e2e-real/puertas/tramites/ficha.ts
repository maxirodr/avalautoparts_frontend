import { z } from 'zod'
import { datos, type Respuesta } from '../../../scripts/puerta/cliente.ts'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import {
  casoNuevo,
  estadoDe,
  ficha,
  piezasPedidas,
  preparar,
  tramiteArmado,
  tramiteDelCaso,
  tramiteEnviado,
} from './datos.ts'

/** Piezas de auto del catálogo oficial que exigen algo: la constancia del ingeniero o el número grabado. */
const EXIGE = { ingeniero: '0360', grabado: '0200' } as const

async function piezaQueExige(mundo: Mundo, que: keyof typeof EXIGE): Promise<string> {
  const [pieza] = await piezasPedidas(mundo, [EXIGE[que]])
  if (pieza === undefined) throw new Error(`No está en el catálogo la pieza ${EXIGE[que]}.`)
  return pieza
}

const conPiezas = (uuids: string[]) => ({
  piezas: uuids.map((pieza_uuid) => ({ pieza_uuid, numero_grabado: null })),
})

/** Un trámite recién abierto con una pieza que exige al ingeniero en la lista. */
export async function conPiezaDelIngeniero(mundo: Mundo) {
  const { tramite } = await tramiteArmado(mundo)
  const pieza = await piezaQueExige(mundo, 'ingeniero')
  await preparar(mundo, (a) => a.put(`/tramites/${tramite}/piezas`, conPiezas([pieza])))
  return tramite
}

const renglones = z.array(
  z.object({ entidad_uuid: z.string().nullable(), persona: z.unknown(), fecha: z.string() }),
)

/** Lo mira Supervisión, que ve el registro de actividad. */
async function confirmoSinAnexo(mundo: Mundo, tramite: string): Promise<boolean> {
  const supervision = await mundo.como('supervision')
  const respuesta = await supervision.get(
    '/identidad/actividad?accion=tramites.sin_anexo_ingeniero&per_page=100',
  )
  return datos(respuesta, renglones).some(
    ({ entidad_uuid, persona }) => entidad_uuid === tramite && persona !== null,
  )
}

const quedoEn = (mundo: Mundo, tramite: string, estado: string) => async () =>
  (await estadoDe(mundo, tramite)) === estado

export const pasosDeLaFicha: Escenarios = {
  'piezas-armar-lista': async ({ yo, mundo }) => {
    const caso = await casoNuevo(mundo)
    const tramite = await tramiteDelCaso(mundo, caso.uuid)
    const piezas = await piezasPedidas(mundo, ['0230'])
    return {
      hacer: async () => [await yo.put(`/tramites/${tramite}/piezas`, conPiezas(piezas))],
      quedoHecho: async () => (await ficha(mundo, tramite)).lista.piezas.length > 0,
    }
  },
  'piezas-sin-numero-grabado': async ({ yo, mundo }) => {
    const caso = await casoNuevo(mundo, { motor: false })
    const tramite = await tramiteDelCaso(mundo, caso.uuid)
    const pieza = await piezaQueExige(mundo, 'grabado')
    return {
      hacer: async () => [await yo.put(`/tramites/${tramite}/piezas`, conPiezas([pieza]))],
      quedoHecho: async () =>
        (await ficha(mundo, tramite)).lista.piezas.some((p) => p.pieza_uuid === pieza),
    }
  },
  'piezas-lista-congelada': async ({ yo, mundo }) => {
    const { tramite } = await tramiteArmado(mundo)
    await preparar(mundo, (a) => a.post(`/tramites/${tramite}/congelar-lista`, { confirmar: true }))
    const [otra = ''] = await piezasPedidas(mundo, ['0080'])
    return {
      hacer: async () => [await yo.put(`/tramites/${tramite}/piezas`, conPiezas([otra]))],
      quedoHecho: async () => (await ficha(mundo, tramite)).lista.piezas.length === 1,
    }
  },
  'anexo-ingeniero': async ({ yo, mundo }) => {
    const tramite = await conPiezaDelIngeniero(mundo)
    return {
      hacer: async () => [await yo.post(`/tramites/${tramite}/anexo-ingeniero`)],
      quedoHecho: async () => (await ficha(mundo, tramite)).ingeniero.anexo_emitido_at !== null,
    }
  },
  'tramite-presentar': async ({ yo, mundo }) => {
    const { tramite } = await tramiteArmado(mundo)
    return {
      hacer: async () => [
        await yo.post(`/tramites/${tramite}/congelar-lista`, { confirmar: true }),
      ],
      quedoHecho: quedoEn(mundo, tramite, 'lista_congelada'),
    }
  },
  'presentar-sin-numero-grabado': async ({ yo, mundo }) => {
    const caso = await casoNuevo(mundo, { motor: false })
    const tramite = await tramiteDelCaso(mundo, caso.uuid)
    const pieza = await piezaQueExige(mundo, 'grabado')
    await preparar(mundo, (a) => a.put(`/tramites/${tramite}/piezas`, conPiezas([pieza])))
    return {
      hacer: async () => [
        await yo.post(`/tramites/${tramite}/congelar-lista`, { confirmar: true }),
      ],
      quedoHecho: quedoEn(mundo, tramite, 'lista_congelada'),
    }
  },
  // Avisa y pide confirmar (DN-53): sin el sí no presenta; con el sí presenta y queda quién y cuándo.
  'presentar-sin-anexo': async ({ yo, mundo }) => {
    const tramite = await conPiezaDelIngeniero(mundo)
    let aviso: Respuesta | undefined
    return {
      hacer: async () => {
        aviso = await yo.post(`/tramites/${tramite}/congelar-lista`)
        return [await yo.post(`/tramites/${tramite}/congelar-lista`, { confirmar: true })]
      },
      quedoHecho: quedoEn(mundo, tramite, 'lista_congelada'),
      ademas: async ([presento]) => {
        // A quien no tiene el permiso lo juzga el rechazo: el aviso es de quien presenta.
        if (presento === undefined || presento.codigo >= 300) return null
        if (aviso?.codigo !== 409 || !aviso.texto.includes('"falta_anexo_ingeniero"')) {
          return `sin confirmar tenía que avisar con 409 falta_anexo_ingeniero y respondió ${String(aviso?.codigo)}`
        }
        if (!aviso.texto.includes('no se van a poder recuperar')) {
          return 'el aviso no dice que sin el informe esas piezas ya no se pueden recuperar'
        }
        return (await confirmoSinAnexo(mundo, tramite))
          ? null
          : 'presentó, pero no quedó en el registro de actividad quién lo confirmó y cuándo'
      },
    }
  },
  'documentacion-en-bahia': async ({ yo, mundo }) => {
    const { tramite } = await tramiteArmado(mundo)
    return {
      hacer: async () => [await yo.post(`/tramites/${tramite}/documentacion-en-bahia`)],
      quedoHecho: async () => (await ficha(mundo, tramite)).documentacion_en_bahia_at !== null,
    }
  },
  'tramite-enviar': async ({ yo, mundo }) => {
    const { tramite } = await tramiteArmado(mundo)
    await preparar(mundo, (a) => a.post(`/tramites/${tramite}/documentacion-en-bahia`))
    return {
      hacer: async () => [await yo.post(`/tramites/${tramite}/enviar`, { confirmar: true })],
      quedoHecho: quedoEn(mundo, tramite, 'enviado'),
    }
  },
  'enviar-sin-documentacion': async ({ yo, mundo }) => {
    const { tramite } = await tramiteArmado(mundo)
    return {
      hacer: async () => [await yo.post(`/tramites/${tramite}/enviar`, { confirmar: true })],
      quedoHecho: quedoEn(mundo, tramite, 'enviado'),
    }
  },
  'circuito-cambiar': async ({ yo, mundo }) => {
    const { tramite } = await tramiteArmado(mundo)
    return {
      hacer: async () => [
        await yo.put(`/tramites/${tramite}/circuito`, { circuito: 'digital_ipv' }),
      ],
      quedoHecho: async () => (await ficha(mundo, tramite)).circuito === 'digital_ipv',
    }
  },
  'correo-registro': async ({ yo, mundo, unico }) => {
    const { tramite } = await tramiteEnviado(mundo)
    const correo = `registro${unico.toLowerCase()}@e2e.test`
    return {
      hacer: async () => [await yo.put(`/tramites/${tramite}/correo-registro`, { correo })],
      quedoHecho: async () => (await ficha(mundo, tramite)).correo_registro === correo,
    }
  },
  'tramite-rechazar': async ({ yo, mundo }) => {
    const { tramite } = await tramiteEnviado(mundo)
    return {
      hacer: async () => [
        await yo.post(`/tramites/${tramite}/rechazar`, { motivo: 'Observado en la prueba' }),
      ],
      quedoHecho: quedoEn(mundo, tramite, 'rechazado'),
    }
  },
  'tramite-rehacer': async ({ yo, mundo }) => {
    const { tramite } = await tramiteEnviado(mundo)
    await preparar(mundo, (a) =>
      a.post(`/tramites/${tramite}/rechazar`, { motivo: 'Para rehacer' }),
    )
    return {
      hacer: async () => [await yo.post(`/tramites/${tramite}/rehacer`)],
      quedoHecho: quedoEn(mundo, tramite, 'armando'),
    }
  },
  'tramite-finalizar': async ({ yo, mundo }) => {
    const { tramite } = await tramiteEnviado(mundo)
    return {
      hacer: async () => [await yo.post(`/tramites/${tramite}/finalizar`)],
      quedoHecho: quedoEn(mundo, tramite, 'finalizado'),
    }
  },
}
