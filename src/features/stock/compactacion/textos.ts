import type { EstadoDeCompactacion, PiezaPuesta, Unidad } from './compactacionApi'

type Tono = 'info' | 'success' | 'warning' | 'danger' | 'muted'

export const ESTADO: Record<EstadoDeCompactacion, string> = {
  esperando_autorizacion: 'Esperando autorización',
  marcada: 'Listo para compactar',
  retirada: 'Se lo llevaron',
  no_autorizada: 'No autorizado',
}

export const TONO_DEL_ESTADO: Record<EstadoDeCompactacion, Tono> = {
  esperando_autorizacion: 'warning',
  marcada: 'info',
  retirada: 'success',
  no_autorizada: 'danger',
}

/** Solo lo que frena: una pieza disponible no lleva aclaración. */
export const ESTADO_COMERCIAL: Record<PiezaPuesta['estado_comercial'], string | null> = {
  disponible: null,
  comprometida: 'Comprometida',
  reservada: 'Señada',
  vendida: 'Vendida',
}

export const rpDe = ({ rp }: { rp: number | null }): string =>
  rp === null ? 'Vehículo sin RP' : `RP ${String(rp)}`

/** «Vehículo entero», «Chasis» o «Cabina»: qué se compacta. */
export const queParte = ({ parte }: Pick<Unidad, 'parte'>): string =>
  parte === null ? 'Vehículo entero' : parte === 'chasis' ? 'Chasis' : 'Cabina'

/** «RP 99001» o «Chasis del RP 99001». */
export const nombreDeLaUnidad = (unidad: Pick<Unidad, 'rp' | 'parte'>): string =>
  unidad.parte === null ? rpDe(unidad) : `${queParte(unidad)} del ${rpDe(unidad)}`

/** Cada unidad tiene su clave: el vehículo partido aparece una vez por parte. */
export const claveDeLaUnidad = (unidad: Pick<Unidad, 'caso_uuid' | 'estructura_uuid'>): string =>
  `${unidad.caso_uuid ?? 'sin-caso'}:${unidad.estructura_uuid ?? 'entero'}`
