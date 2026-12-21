import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'

const avisosDeCompaniaSchema = z.object({
  tramitadores: z.array(
    z.object({
      id: z.number(),
      nombre: z.string(),
      email: z.string().nullable(),
      activo: z.boolean(),
      avisos: z.array(z.string()),
    }),
  ),
  /** Un aviso apagado sigue acá: se puede dejar elegido para cuando se prenda. */
  avisos_disponibles: z.array(
    z.object({ tipo_aviso: z.string(), nombre: z.string(), activo: z.boolean() }),
  ),
})
export type AvisosDeCompania = z.infer<typeof avisosDeCompaniaSchema>

const envioSchema = z.object({
  asunto: z.string(),
  cuerpo: z.string().nullable(),
  email: z.string().nullable(),
  estado: z.string(),
  creado_at: z.string(),
  enviado_at: z.string().nullable(),
})
export type Envio = z.infer<typeof envioSchema>

export const fetchAvisosDeCompania = (compania: number) =>
  apiRequest(`/avisos/companias/${compania}/tramitadores`, { schema: avisosDeCompaniaSchema })

export const guardarAvisosDeCompania = (
  compania: number,
  tramitadores: { id: number; avisos: string[] }[],
) =>
  apiRequest(`/avisos/companias/${compania}/tramitadores`, {
    method: 'PUT',
    body: { tramitadores },
    schema: z.null(),
  })

export const fetchEnviosDeCompania = (compania: number, page: number) =>
  apiPage(`/avisos/companias/${compania}/envios?page=${page}`, { itemSchema: envioSchema })

/** Lo que se le avisó al tramitador sobre un caso. */
export const fetchAvisosDelCaso = (caso: string) =>
  apiRequest(`/casos/${encodeURIComponent(caso)}/avisos`, { schema: z.array(envioSchema) })
