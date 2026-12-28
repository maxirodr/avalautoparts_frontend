import { apiRequest } from '@/shared/api/httpClient'
import { companiaSchema, tramitadorSchema } from './companiasApi'

export interface CompaniaPedida {
  razon_social: string
  cuit: string | null
  emails: string[]
  telefono: string | null
  direccion: string | null
  costo_04c: string | null
  activo: boolean
}
export interface TramitadorPedido {
  nombre: string
  email: string
  telefono: string | null
  activo: boolean
}

const rutaDe = (uuid: string) => `/casos/companias/${encodeURIComponent(uuid)}`

/** Sin `uuid` la agrega a la lista; con `uuid` cambia sus datos. */
export const guardarCompania = (uuid: string | null, body: CompaniaPedida) =>
  apiRequest(uuid === null ? '/casos/companias' : rutaDe(uuid), {
    method: uuid === null ? 'POST' : 'PUT',
    body,
    schema: companiaSchema,
  })

export const guardarTramitador = (compania: string, uuid: string | null, body: TramitadorPedido) =>
  apiRequest(
    uuid === null
      ? `${rutaDe(compania)}/tramitadores`
      : `${rutaDe(compania)}/tramitadores/${encodeURIComponent(uuid)}`,
    { method: uuid === null ? 'POST' : 'PUT', body, schema: tramitadorSchema },
  )
