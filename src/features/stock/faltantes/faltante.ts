import type { Faltante, Resolucion } from './faltantesApi'

type Tono = 'success' | 'warning' | 'muted'

export const RESOLUCIONES: readonly { value: Resolucion; label: string }[] = [
  { value: 'ubicacion_corregida', label: 'Estaba en otro lugar: corregir la ubicación' },
  { value: 'baja', label: 'No está: dar de baja del stock' },
  { value: 'aparecio', label: 'Apareció' },
]

const HECHO: Record<Resolucion, { texto: string; tono: Tono }> = {
  ubicacion_corregida: { texto: 'Ubicación corregida', tono: 'success' },
  baja: { texto: 'Baja del stock aplicada', tono: 'muted' },
  aparecio: { texto: 'Apareció', tono: 'success' },
}

/** Qué se hizo con la diferencia, o en qué está. */
export function queSeHizo({ estado, resolucion }: Faltante): { texto: string; tono: Tono } {
  if (estado === 'esperando_aprobacion') return { texto: 'Esperando aprobación', tono: 'warning' }
  if (resolucion !== null) return HECHO[resolucion]
  return estado === 'resuelto'
    ? { texto: 'Resuelto', tono: 'success' }
    : { texto: 'Por resolver', tono: 'warning' }
}

export const DE_DONDE_SALE: Record<Faltante['origen'], string> = {
  registro: 'La buscaron y no estaba',
  remito: 'No llegó con su remito interno',
  rechazo_orden: 'Nace del rechazo de una orden',
}
