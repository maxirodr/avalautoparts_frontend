import { z } from 'zod'
import { downloadFile } from '@/shared/api/downloadFile'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'

const personaSchema = z.object({ uuid: z.string(), nombre: z.string() })

const registroSchema = z.object({
  id: z.number(),
  fecha: z.string(),
  persona: personaSchema.nullable(),
  descripcion: z.string(),
  resultado: z.enum(['ok', 'denegado', 'error']),
  excepcion: z.boolean(),
  ingreso: z.boolean(),
  desde: z.object({
    ip: z.string().nullable(),
    dispositivo: z.string().nullable(),
    sucursal: z.string().nullable(),
  }),
  detalle: z.record(z.string(), z.unknown()).nullable(),
})
export type Registro = z.infer<typeof registroSchema>

const accionesSchema = z.array(z.object({ accion: z.string(), etiqueta: z.string() }))

export interface FiltrosDeActividad {
  categoria: string
  persona: string
  accion: string
  resultado: string
  desde: string
  hasta: string
}

const RAIZ = '/identidad/actividad'

export const fetchActividad = (filtros: FiltrosDeActividad, page: number) =>
  apiPage(`${RAIZ}${queryString({ ...filtros, page })}`, { itemSchema: registroSchema })

export const fetchAcciones = () => apiRequest(`${RAIZ}/acciones`, { schema: accionesSchema })

export const fetchPersonasDelRegistro = () =>
  apiRequest(`${RAIZ}/personas`, { schema: z.array(personaSchema) })

/** El Excel lleva los mismos filtros que se están viendo. */
export const exportarActividad = (filtros: FiltrosDeActividad) =>
  downloadFile(`${RAIZ}/exportar${queryString({ ...filtros })}`, 'registro-de-actividad.xlsx')
