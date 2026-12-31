import { queryString } from '@/shared/api/queryString'

export const RUTA_ORDENES = '/ordenes'
export const RUTA_TRABAJO = `${RUTA_ORDENES}/trabajo`
export const RUTA_CONSULTAS = `${RUTA_ORDENES}/consultas`
export const rutaDeConsulta = (uuid: string) => `${RUTA_CONSULTAS}/${uuid}`
export const RUTA_PEDIDO = `${RUTA_ORDENES}/pedido`

interface DeDondeSale {
  /** El vehículo (su caso). */
  caso: string
  pieza?: string | null
  /** La consulta que este pedido termina. */
  consulta?: string | null
}

/** El pedido arranca siempre desde un vehículo: la ficha de la pieza o la consulta respondida. */
export const rutaDePedido = ({ caso, pieza, consulta }: DeDondeSale) =>
  `${RUTA_PEDIDO}${queryString({ caso, pieza, consulta })}`
