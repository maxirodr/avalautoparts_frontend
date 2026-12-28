import { z } from 'zod'

export const opcionSchema = z.object({ valor: z.string(), etiqueta: z.string() })
export type Opcion = z.infer<typeof opcionSchema>

/** Un estado con la palabra y el color que eligió el cliente. */
export const estadoSchema = opcionSchema.extend({ color: z.string().nullable() })
export type EstadoConEtiqueta = z.infer<typeof estadoSchema>

export const itemSchema = z.object({ id: z.number(), nombre: z.string() })
export type Item = z.infer<typeof itemSchema>

export const companiaRefSchema = z.object({ uuid: z.string(), razon_social: z.string() })
export const documentoFaltanteSchema = z.object({ codigo: z.string(), nombre: z.string() })
