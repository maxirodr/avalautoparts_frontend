import type { PiezaALaVista } from '../deposito/DatosDeLaPieza'
import { comoConservacion } from '../deposito/estanterias'
import { CONSERVACION } from '../mostrador/etiquetas'
import type { EstadoDeRemito, LineaDeRemito, Remito, RemitoEnLista } from './remitosApi'

type Tono = 'info' | 'success' | 'warning' | 'danger'

/** Cómo se dice cada momento del remito, y qué quiere decir para quien lo mira. */
export const ESTADO_DE_REMITO: Record<EstadoDeRemito, { texto: string; tono: Tono; lead: string }> =
  {
    armado: {
      texto: 'En preparación',
      tono: 'warning',
      lead: 'Todavía no salió: las piezas siguen en su lugar. Toma su número al despacharlo.',
    },
    despachado: {
      texto: 'Despachado',
      tono: 'info',
      lead: 'Las piezas están viajando. En destino se confirma pieza por pieza lo que llegó.',
    },
    recibido: { texto: 'Recibido', tono: 'success', lead: 'Llegó completo a destino.' },
    con_diferencias: {
      texto: 'Recibido con diferencias',
      tono: 'danger',
      lead: 'Lo que no llegó quedó como diferencia en el control de faltantes.',
    },
  }

export const tituloDelRemito = ({ numero, etiqueta }: RemitoEnLista): string =>
  numero === null ? 'Remito en preparación' : `Remito interno ${etiqueta}`

/** La pieza de un renglón del remito, como se la ve en cualquier lista de piezas. */
export const comoPieza = (linea: LineaDeRemito): PiezaALaVista => ({
  uuid: linea.pieza_uuid,
  nombre: linea.nombre,
  rp: linea.rp,
  vehiculo: linea.vehiculo,
  con_documentacion: linea.con_documentacion,
  identificacion: linea.identificacion,
  donde: linea.origen_texto,
  solo_venta_directa: false,
})

/** «Bueno», o nada si todavía no se calificó. */
export function estadoDeLaLinea({ estado_conservacion }: LineaDeRemito): string | null {
  const valor = comoConservacion(estado_conservacion ?? '')
  return valor === null ? null : CONSERVACION[valor]
}

/** «4 (3 con documentación · 1 sin documentación)». */
export function cuentaDePiezas({ lineas }: Remito): string {
  const con = lineas.filter(({ con_documentacion }) => con_documentacion).length
  const sin = lineas.length - con
  const detalle = [
    con === 0 ? null : `${String(con)} con documentación`,
    sin === 0 ? null : `${String(sin)} sin documentación`,
  ].filter((parte) => parte !== null)
  return detalle.length === 0 ? '0' : `${String(lineas.length)} (${detalle.join(' · ')})`
}
