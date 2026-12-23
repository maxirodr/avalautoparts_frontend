import { z } from 'zod'
import type { NuevoEnvio } from '@/shared/offline/cola'
import { nuevoUuid } from '@/shared/offline/uuid'
import { vehiculoSchema, type Vehiculo } from '../api/predioApi'

/** Lo que el receptor dijo de una pieza. La que no tocó queda a confirmar en el vehículo. */
const marcaSchema = z.object({
  descripcion: z.string(),
  estado: z.enum(['esta', 'falta', 'rota']),
  /** Cuántas buenas llegaron de las que faltan o están rotas («dos cubiertas y no cinco»). */
  quedan: z.number(),
})
export type MarcaDePieza = z.infer<typeof marcaSchema>
/** Por el uuid de la pieza. */
export type MarcasDePiezas = Record<string, MarcaDePieza>

export const cargaSchema = z.object({
  /** Nace en el celular y es la recepción: reenviarla no la duplica (ADR-006 §3). */
  uuid: z.string(),
  paso: z.union([z.literal(1), z.literal(2)]),
  vehiculo: vehiculoSchema.nullable(),
  /** No está cargado: se registra igual, con la patente que se ve. */
  porIdentificar: z.boolean(),
  dominio: z.string(),
  sector: z.object({ uuid: z.string(), nombre: z.string() }).nullable(),
  marcas: z.record(z.string(), marcaSchema),
  comentario: z.string(),
})
export type CargaDeRecepcion = z.infer<typeof cargaSchema>

export const VERSION_DE_LA_CARGA = 1

export const cargaNueva = (): CargaDeRecepcion => ({
  uuid: nuevoUuid(),
  paso: 1,
  vehiculo: null,
  porIdentificar: false,
  dominio: '',
  sector: null,
  marcas: {},
  comentario: '',
})

export const nombreDelVehiculo = ({ rp, dominio, marca, modelo }: Vehiculo): string =>
  [rp === null ? null : `RP ${String(rp)}`, dominio, marca, modelo]
    .filter((dato) => dato !== null)
    .join(' · ')

export const nombreDeLaCarga = ({ vehiculo, dominio }: CargaDeRecepcion): string =>
  vehiculo === null
    ? `Vehículo por identificar${dominio === '' ? '' : ` · ${dominio}`}`
    : nombreDelVehiculo(vehiculo)

/** Lo que se manda al dar por recibido. */
export function envioDeRecepcion(
  carga: CargaDeRecepcion,
  userId: string,
  recibidaAt: string,
): NuevoEnvio {
  const comun = {
    uuid: carga.uuid,
    sector_uuid: carga.sector?.uuid ?? '',
    recibida_at: recibidaAt,
    comentario: carga.comentario.trim() === '' ? null : carga.comentario.trim(),
  }
  const base = { id: carga.uuid, userId, tipo: 'recepcion', carga }
  if (carga.vehiculo === null) {
    return {
      ...base,
      titulo: nombreDeLaCarga(carga),
      path: '/predio/vehiculos-por-identificar',
      cuerpo: { ...comun, dominio: carga.dominio === '' ? null : carga.dominio },
    }
  }
  const marcas = Object.entries(carga.marcas)
  return {
    ...base,
    titulo: `Recepción de ${nombreDeLaCarga(carga)}`,
    path: '/predio/recepciones',
    cuerpo: {
      ...comun,
      caso_uuid: carga.vehiculo.uuid,
      diferencias: marcas
        .filter(([, { estado }]) => estado !== 'esta')
        .map(([pieza_uuid, { estado, quedan }]) => ({ pieza_uuid, tipo: estado, quedan })),
      piezas_confirmadas: marcas
        .filter(([, { estado }]) => estado === 'esta')
        .map(([pieza]) => pieza),
    },
  }
}
