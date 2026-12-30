import { z } from 'zod'

/** Forma de la tarjeta: la oblea leída, y su lugar si quien la usa también ubica. */
export const esquemaDeEtiquetado = (ubica: boolean) =>
  z.object({
    codigo: ubica
      ? z.string().trim().max(512, 'Es demasiado largo para una oblea.')
      : z
          .string()
          .trim()
          .min(1, 'Escaneá la oblea o tipeá su número.')
          .max(512, 'Es demasiado largo para una oblea.'),
    estanteria: ubica ? z.string().min(1, 'Elegí la estantería.') : z.string(),
    estado_conservacion: z.string(),
    observacion: z.string().trim().max(255, 'Hasta 255 letras.'),
  })
export type Etiquetado = z.output<ReturnType<typeof esquemaDeEtiquetado>>

export const CAMPOS_DE_ETIQUETADO = [
  'codigo',
  'estanteria',
  'estado_conservacion',
  'observacion',
] as const
