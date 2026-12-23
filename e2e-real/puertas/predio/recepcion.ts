import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { Escenario, Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import {
  casoNuevo,
  como,
  estaEn,
  lista,
  RECEPCIONES,
  recibido,
  sectores,
  subirFoto,
  vehiculo,
  type Caso,
  type Sectores,
} from './datos.ts'

const recepcionSchema = z.object({
  vehiculo: z.object({ uuid: z.string().nullable() }),
  apto: z.boolean(),
  motivo_no_apto: z.string().nullable(),
  comentario: z.string().nullable(),
})

const delDia = (mundo: Mundo, filtro = '') =>
  como(
    mundo,
    'administracion',
    (c) => c.get(`${RECEPCIONES}?per_page=100${filtro}`),
    z.array(recepcionSchema),
  )

const recepcionesDe = async (mundo: Mundo, caso: Caso) =>
  (await delDia(mundo)).filter(({ vehiculo: suyo }) => suyo.uuid === caso.uuid)

const sugeridas = (mundo: Mundo, caso: Caso) =>
  como(
    mundo,
    'predio',
    (c) => c.get(`/stock/vehiculos/${caso.uuid}/piezas-sugeridas`),
    z.object({ piezas: z.array(z.unknown()) }),
  )

interface Recibir {
  tipo?: 'ipv' | 'formulario_08'
  dosVeces?: boolean
  sector?: keyof Sectores
  yaRecibido?: boolean
  revisar?: (mundo: Mundo, caso: Caso) => Promise<string | null>
}

const recibir =
  ({ tipo = 'ipv', dosVeces = false, sector = 'libre', yaRecibido = false, revisar }: Recibir) =>
  async ({ yo, mundo, unico }: Parameters<Escenario>[0]) => {
    const caso = await casoNuevo(mundo, unico, tipo)
    const lugares = await sectores(mundo)
    if (yaRecibido) await recibido(mundo, caso)
    const destino = yaRecibido ? lugares.otro : lugares[sector]
    const cuerpo = {
      uuid: randomUUID(),
      caso_uuid: caso.uuid,
      sector_uuid: destino,
      comentario: `Puerta ${unico}`,
    }
    return {
      hacer: async () =>
        dosVeces
          ? [await yo.post(RECEPCIONES, cuerpo), await yo.post(RECEPCIONES, cuerpo)]
          : [await yo.post(RECEPCIONES, cuerpo)],
      quedoHecho: async () =>
        yaRecibido ? estaEn(mundo, destino, caso) : (await vehiculo(mundo, caso)).en_predio,
      ...(revisar === undefined
        ? {}
        : {
            ademas: async () =>
              (await vehiculo(mundo, caso)).en_predio ? revisar(mundo, caso) : null,
          }),
    }
  }

export const recepcion: Escenarios = {
  'recepcion-recibir': recibir({
    revisar: async (mundo, caso) =>
      (await sugeridas(mundo, caso)).piezas.length > 0
        ? null
        : 'recibido, pero sus piezas no entraron al stock como sugeridas',
  }),
  'recepcion-no-apto': recibir({
    revisar: async (mundo, caso) => {
      const [suya] = await recepcionesDe(mundo, caso)
      return suya?.apto === false && (suya.motivo_no_apto ?? '') !== ''
        ? null
        : 'un vehículo que todavía no se puede desarmar quedó recibido sin su motivo de no apto'
    },
  }),
  'recepcion-08': recibir({
    tipo: 'formulario_08',
    revisar: async (mundo, caso) =>
      (await sugeridas(mundo, caso)).piezas.length === 0 ? null : 'el 08 cargó piezas al stock',
  }),
  'recepcion-reenvio-sin-senal': recibir({
    dosVeces: true,
    revisar: async (mundo, caso) =>
      (await recepcionesDe(mundo, caso)).length === 1
        ? null
        : 'el reenvío con la misma clave dejó dos recepciones',
  }),
  'recepcion-sector-lleno': recibir({ sector: 'lleno' }),
  'recepcion-ya-en-el-predio': recibir({ yaRecibido: true }),
  'recepcion-fotos': async ({ yo, mundo, unico }) => {
    const caso = await casoNuevo(mundo, unico)
    const uuid = await recibido(mundo, caso)
    const antes = (await vehiculo(mundo, caso)).fotos.length
    return {
      hacer: async () => [await subirFoto(yo, `${RECEPCIONES}/${uuid}/fotos`)],
      quedoHecho: async () => (await vehiculo(mundo, caso)).fotos.length > antes,
    }
  },
  'vehiculo-por-identificar': async ({ yo, mundo, unico }) => {
    const { libre } = await sectores(mundo)
    const comentario = `Sin cargar ${unico} ${randomUUID().slice(0, 6)}`
    return {
      hacer: async () => [
        await yo.post('/predio/vehiculos-por-identificar', {
          uuid: randomUUID(),
          sector_uuid: libre,
          comentario,
        }),
      ],
      quedoHecho: async () =>
        (await delDia(mundo, '&sin_identificar=1')).some((una) => una.comentario === comentario),
    }
  },
}

/** Lo que trae la lista de recepciones del día: la de este vehículo. */
export const traeLaRecepcion: Escenario = async ({ yo, mundo, unico }) => {
  const caso = await casoNuevo(mundo, unico)
  await recibido(mundo, caso)
  return {
    hacer: async () => [await yo.get(`${RECEPCIONES}?per_page=100`)],
    trajo: ([respuesta]) =>
      lista(respuesta, recepcionSchema).some(({ vehiculo: suyo }) => suyo.uuid === caso.uuid),
  }
}

/** Uno que llegó sin estar cargado: la lista de los por identificar lo tiene que traer. */
export const traeLosPorIdentificar: Escenario = async ({ yo, mundo, unico }) => {
  const { libre } = await sectores(mundo)
  const comentario = `Sin cargar ${unico} ${randomUUID().slice(0, 6)}`
  await como(
    mundo,
    'predio',
    (c) =>
      c.post('/predio/vehiculos-por-identificar', {
        uuid: randomUUID(),
        sector_uuid: libre,
        comentario,
      }),
    z.unknown(),
  )
  return {
    hacer: async () => [await yo.get(`${RECEPCIONES}?sin_identificar=1&per_page=100`)],
    trajo: ([respuesta]) =>
      lista(respuesta, recepcionSchema).some((una) => una.comentario === comentario),
  }
}

export const mover =
  (sector: keyof Sectores): Escenario =>
  async ({ yo, mundo, unico }) => {
    const caso = await casoNuevo(mundo, unico)
    await recibido(mundo, caso)
    const destino = (await sectores(mundo))[sector]
    return {
      hacer: async () => [
        await yo.post(`/predio/vehiculos/${caso.uuid}/ubicacion`, {
          uuid: randomUUID(),
          sector_uuid: destino,
        }),
      ],
      quedoHecho: () => estaEn(mundo, destino, caso),
    }
  }
