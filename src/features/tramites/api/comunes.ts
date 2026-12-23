import { z } from 'zod'
import { API_PREFIX, apiBaseUrl } from '@/shared/api/config'

export const texto = z.string().nullable()

export const circuitoSchema = z.enum(['fisica_04d', 'digital_ipv'])
export type Circuito = z.infer<typeof circuitoSchema>
export const NOMBRE_DEL_CIRCUITO: Record<Circuito, string> = {
  fisica_04d: '04D · papel',
  digital_ipv: 'IPV · digital',
}
export const OPCIONES_DE_CIRCUITO = [
  { value: 'fisica_04d', label: 'Baja física · 04D' },
  { value: 'digital_ipv', label: 'Baja digital · IPV' },
] as const

export const estadoDelTramiteSchema = z.enum([
  'armando',
  'lista_congelada',
  'enviado',
  'finalizado',
  'rechazado',
])
export const semaforoSchema = z.enum(['rojo', 'blanco', 'azul'])

/** PHP manda `[]` cuando un mapa está vacío. */
export const mapaDe = <T>(valor: z.ZodType<T>) =>
  z.union([
    z.record(z.string(), valor),
    z.array(z.never()).transform((): Record<string, T> => ({})),
  ])

export const papelSchema = z.object({
  archivo_uuid: z.string(),
  nombre: texto,
  subido_at: z.string(),
})
export type Papel = z.infer<typeof papelSchema>

export const piezaSchema = z.object({
  pieza_uuid: z.string(),
  codigo: texto,
  descripcion: z.string(),
})
export type Pieza = z.infer<typeof piezaSchema>

/** Un archivo se abre en otra pestaña con la misma sesión; el servidor decide si esa persona puede. */
export const urlDelArchivo = (uuid: string) =>
  `${apiBaseUrl}${API_PREFIX}/archivos/${encodeURIComponent(uuid)}`

export function conArchivo(archivo: File, datos: Record<string, string> = {}): FormData {
  const body = new FormData()
  body.set('archivo', archivo)
  for (const [campo, valor] of Object.entries(datos)) {
    if (valor !== '') body.set(campo, valor)
  }
  return body
}
