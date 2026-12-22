import { readFileSync } from 'node:fs'
import { z } from 'zod'
import { ADMINISTRADOR_DE_AREA, USUARIOS } from './usuarios.ts'

/**
 * si: lo hace. no: 401 o 403. regla: tiene el permiso y la frena una regla del negocio (422).
 * vacio: puede mirar y no le aparece nada. propio: actúa solo sobre lo suyo y no toca lo de otro.
 * oculto: lo de otro, pedido por su id, responde igual que un id que no existe. Cualquier otra palabra corta la puerta.
 */
export const permiso = z.enum(['si', 'no', 'regla', 'vacio', 'propio', 'oculto', 'sin definir'])
export type Permiso = z.infer<typeof permiso>

const accionSchema = z.object({
  id: z.string().min(1),
  accion: z.string().min(1),
  rutas: z.array(z.string().min(1)),
  pantalla: z.boolean(),
  fuente: z.string().min(1),
  puede: z.record(z.string(), permiso),
  /** El código de la regla que frena a los que dicen «regla». */
  regla: z.string().min(1).optional(),
  /** Los códigos que puede responder a los que dicen «propio». */
  respuestas: z.array(z.number().int()).min(1).optional(),
  nota: z.string().optional(),
})

/** Lo que cada usuario puede hacer. Lo escribe otra persona a partir de lo que pidió el cliente. */
const esperadoSchema = z.object({
  modulo: z.string().min(1),
  rutas: z.array(z.string().min(1)).min(1),
  acciones: z.array(accionSchema).min(1),
})

export type AccionEsperada = z.infer<typeof accionSchema>
export type Esperado = z.infer<typeof esperadoSchema>

export function leerEsperado(texto: string): Esperado {
  return esperadoSchema.parse(JSON.parse(texto))
}

export const cargarEsperado = (archivo: string): Esperado =>
  leerEsperado(readFileSync(archivo, 'utf8'))

/** Los 12 de siempre, más el administrador de área si el módulo lo nombra. */
export function usuariosDe(esperado: Esperado): string[] {
  const nombraArea = esperado.acciones.some(({ puede }) => ADMINISTRADOR_DE_AREA in puede)
  return nombraArea ? [...USUARIOS, ADMINISTRADOR_DE_AREA] : [...USUARIOS]
}

/** A los 12 les toca todo. El administrador de área no es uno de ellos: solo lo que lo nombra. */
export const leToca = ({ puede }: AccionEsperada, usuario: string): boolean =>
  usuario !== ADMINISTRADOR_DE_AREA || usuario in puede

/** Un usuario que falta en la fila no es un "no": nadie lo definió. */
export const permisoDe = (accion: AccionEsperada, usuario: string): Permiso =>
  accion.puede[usuario] ?? 'sin definir'
