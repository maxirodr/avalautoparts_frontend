import { apiRequest } from '@/shared/api/httpClient'
import { fichaSchema } from './fichaApi'

export interface MovimientoPedido {
  tipo: string
  /** Con hora y zona; `null` es «ahora». */
  fecha: string | null
  comentario: string | null
}

const parteDelCaso = (uuid: string, parte: string) => `/casos/${encodeURIComponent(uuid)}/${parte}`

export const registrarMovimiento = (uuid: string, body: MovimientoPedido) =>
  apiRequest(parteDelCaso(uuid, 'movimientos'), {
    method: 'POST',
    body,
    schema: fichaSchema,
  })
export const pedirAnulacion = (uuid: string, motivo: string) =>
  apiRequest(parteDelCaso(uuid, 'anulacion'), {
    method: 'POST',
    body: { motivo },
    schema: fichaSchema,
  })
export const marcarComplicado = (uuid: string, motivo: string) =>
  apiRequest(parteDelCaso(uuid, 'complicado'), {
    method: 'POST',
    body: { motivo },
    schema: fichaSchema,
  })
export const levantarComplicado = (uuid: string, motivo: string) =>
  apiRequest(parteDelCaso(uuid, 'complicado'), {
    method: 'DELETE',
    body: { motivo: motivo === '' ? null : motivo },
    schema: fichaSchema,
  })
