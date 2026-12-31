import { z } from 'zod'

/** Forma del pedido, con los límites del servidor. Lo que se puede pedir lo decide el servidor. */
export const esquemaDelPedido = z.object({
  pieza_uuid: z.string().min(1, 'Elegí la pieza.'),
  nota: z.string().trim().max(500, 'La nota puede tener hasta 500 caracteres.'),
  cliente_nombre: z
    .string()
    .trim()
    .max(120, 'El nombre del cliente puede tener hasta 120 caracteres.'),
  sucursal_retiro_uuid: z.string(),
  dirigida_a_uuid: z.string(),
  cliente_esperando: z.boolean(),
  motivo_excepcion: z.string().trim().max(500, 'El motivo puede tener hasta 500 caracteres.'),
})
export type DatosDelPedido = z.output<typeof esquemaDelPedido>

export const CAMPOS_DEL_PEDIDO = [
  'pieza_uuid',
  'nota',
  'cliente_nombre',
  'sucursal_retiro_uuid',
  'dirigida_a_uuid',
  'cliente_esperando',
  'motivo_excepcion',
] as const

export const vacioEsNull = (texto: string): string | null => (texto === '' ? null : texto)
