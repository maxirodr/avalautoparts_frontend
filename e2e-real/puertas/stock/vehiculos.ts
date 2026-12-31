import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { como, recibido, type Caso } from '../predio/datos.ts'
import { sugeridasDe } from './datos.ts'
import { unDeposito } from './depositos.ts'

const casoSchema = z.object({ uuid: z.string(), rp: z.number() })
const esperados = z.array(z.object({ piezas: z.array(z.object({ uuid: z.string() })) }))

interface Como {
  /** Solo la camioneta y el camión separan la cabina. */
  tipo?: 'auto' | 'camioneta'
  /** Con el número del trámite cargado: el vehículo ya está dado de baja. */
  deBaja?: boolean
  /** Sin piezas pedidas no hay nada puesto ni trámite de piezas que esperar. */
  sinPiezas?: boolean
}

/** Un vehículo inventado, cargado por administración y ya recibido en el predio. */
export async function vehiculoRecibido(mundo: Mundo, unico: string, como_: Como = {}) {
  const pedibles = como_.sinPiezas
    ? []
    : ((await como(mundo, 'predio', (c) => c.get('/predio/vehiculos-esperados'), esperados)).find(
        ({ piezas }) => piezas.length > 0,
      )?.piezas ?? [])
  const numero = `TR-E2E-${unico}${randomUUID().slice(0, 4)}`.slice(0, 30)
  const caso: Caso = await como(
    mundo,
    'administracion',
    (c) =>
      c.post('/casos', {
        tipo_caso: 'ipv',
        variante_08: null,
        vehiculo: {
          numero_chasis: `CHASIS${unico}${randomUUID().slice(0, 6)}`,
          anio: 2019,
          tipo_vehiculo: como_.tipo ?? 'auto',
        },
        piezas_pedidas: pedibles.map(({ uuid }) => ({ pieza: uuid, recuperable: true })),
        ...(como_.deBaja ? { formularios: [{ parte: 'vehiculo', numero_tramite: numero }] } : {}),
      }),
    casoSchema,
  )
  await recibido(mundo, caso)
  return caso
}

/** Recibe en el depósito de la puerta, como quien trabaja ahí. */
export async function recibirEnDeposito(mundo: Mundo, piezas: string[]): Promise<string> {
  const deposito = await unDeposito(mundo)
  await como(
    mundo,
    'deposito',
    (c) => c.post(`/stock/deposito/${deposito}/recepciones`, { piezas }),
    z.unknown(),
  )
  return deposito
}

/** Una pieza de un vehículo recién recibido, ya bajada al depósito: espera estantería. */
export async function piezaEnDeposito(mundo: Mundo, unico: string) {
  const caso = await vehiculoRecibido(mundo, unico)
  const [pieza] = await sugeridasDe(mundo, caso)
  if (pieza === undefined) throw new Error('El vehículo recibido no trajo piezas.')
  const deposito = await recibirEnDeposito(mundo, [pieza.uuid])
  return { caso, pieza: pieza.uuid, deposito }
}

export const filaDeDeposito = z.object({
  uuid: z.string(),
  recibida: z.boolean(),
  situacion: z.string(),
  solo_venta_directa: z.boolean(),
  oblea: z
    .object({
      numero: z.string(),
      pegada: z.boolean(),
      perdida: z.boolean(),
      se_puede_pegar: z.boolean(),
    })
    .nullable(),
})
export type FilaDeDeposito = z.infer<typeof filaDeDeposito>

/** Las piezas de un vehículo como las ve el depósito al buscar su lote. */
export const loteDe = async (mundo: Mundo, rp: number): Promise<FilaDeDeposito[]> =>
  (
    await como(
      mundo,
      'deposito',
      (c) => c.get(`/stock/deposito/lote?rp=${String(rp)}`),
      z.object({ piezas: z.array(filaDeDeposito) }),
    )
  ).piezas

export const enElLote = async (mundo: Mundo, rp: number, pieza: string) =>
  (await loteDe(mundo, rp)).find(({ uuid }) => uuid === pieza)
