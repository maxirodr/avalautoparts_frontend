import type { Expediente } from '../api/casos08Api'

/** Si lleva factura y si eso ya se sabe son dos datos distintos. */
export function facturaDelExpediente({ factura_determinada, lleva_factura }: Expediente): string {
  if (!factura_determinada) return 'Sin determinar'
  return lleva_factura === true ? 'Sí' : 'No'
}
