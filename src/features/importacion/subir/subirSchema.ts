import { z } from 'zod'
import { archivoObligatorioSchema } from '@/shared/forms/archivoElegido'

/** La forma del formulario, con los límites de SubirPlanillaRequest. */
export const subirSchema = z.object({
  tipo: z.string().min(1, 'Elegí qué planilla vas a subir.'),
  ubicacion: z.string(),
  desde: z.union([z.literal(''), z.iso.date('La fecha no es válida.')]),
  hoja: z.string().trim().max(100, 'El nombre de la hoja es demasiado largo.'),
  archivo: archivoObligatorioSchema,
})

export type SubirInput = z.input<typeof subirSchema>

export const CAMPOS_DE_LA_SUBIDA = ['tipo', 'ubicacion', 'desde', 'hoja', 'archivo'] as const

export const ARCHIVOS_ACEPTADOS = '.xlsx,.xls,.csv'
