import { z } from 'zod'

export const esquemaDeAlta = z.object({
  pieza_catalogo: z.string().min(1, 'Elegí la pieza.'),
  estado_conservacion: z.string().min(1, 'Ponele el estado a la pieza.'),
  observacion: z.string().trim().max(255, 'Hasta 255 letras.'),
  estanteria: z.string(),
})
export type DatosDeAlta = z.output<typeof esquemaDeAlta>

export const CAMPOS_DE_ALTA = [
  'pieza_catalogo',
  'estado_conservacion',
  'observacion',
  'estanteria',
] as const
