import { z } from 'zod'
import { achicarFoto } from '@/shared/offline/achicarFoto'

export const personaSchema = z.object({ uuid: z.string(), nombre: z.string() })
export type Persona = z.infer<typeof personaSchema>

export const fotoSchema = z.object({
  uuid: z.string(),
  url: z.string(),
  url_miniatura: z.string(),
})

export const vehiculoSchema = z.object({
  caso_uuid: z.string(),
  rp: z.number().nullable(),
  marca: z.string().nullable(),
  modelo: z.string().nullable(),
  anio: z.number().nullable(),
  /** Zona y sector donde está hoy. */
  donde_esta: z.string().nullable(),
})
export type Vehiculo = z.infer<typeof vehiculoSchema>

/** Del vehículo partido, en qué parte está la pieza. Null: el vehículo está entero o la pieza está suelta. */
export const parteSchema = z.enum(['chasis', 'cabina']).nullable()
export type Parte = z.infer<typeof parteSchema>

/** La pieza del catálogo, con la condición con la que se entrega («SIN LA TRABA»). */
export const piezaPedida = {
  /** Null: la pieza no estaba cargada en el stock. */
  uuid: z.string().nullable(),
  catalogo_uuid: z.string().nullable(),
  codigo: z.string().nullable(),
  descripcion: z.string().nullable(),
  condicion_entrega: z.string().nullable(),
}

/** Suma la foto al formulario, achicada como las demás fotos del celular. */
export async function sumarFoto(datos: FormData, foto: File | null): Promise<void> {
  if (foto === null) return
  const { bytes, mime, nombre } = await achicarFoto(foto)
  datos.set('foto', new Blob([bytes], { type: mime }), nombre)
}
