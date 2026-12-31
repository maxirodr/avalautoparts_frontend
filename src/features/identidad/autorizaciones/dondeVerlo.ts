import { rutaDelCaso } from '@/features/casos/rutasDeCasos'
import { rutaDeOrden } from '@/features/ordenes/rutasDeOrdenes'
import type { Autorizacion } from './autorizacionesApi'

/** Dónde se ve aquello sobre lo que se decide. Cada módulo suma lo suyo cuando tiene pantalla. */
const PANTALLAS: ReadonlyMap<string, { texto: string; ruta: (uuid: string) => string }> = new Map([
  ['caso', { texto: 'Ver el caso', ruta: rutaDelCaso }],
  ['orden_desarme', { texto: 'Ver la orden de desarme', ruta: rutaDeOrden }],
])

export function dondeVerlo({ sujeto }: Autorizacion): { texto: string; ruta: string } | null {
  const pantalla = sujeto == null ? undefined : PANTALLAS.get(sujeto.tipo)
  return sujeto == null || pantalla === undefined
    ? null
    : { texto: pantalla.texto, ruta: pantalla.ruta(sujeto.uuid) }
}
