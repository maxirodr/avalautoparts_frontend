/** Los datos inventados de los remitos simulados: piezas, lugares y cómo se arma cada remito. */

/** Una pieza que está en Centro y se puede mandar; las obleas son inventadas. */
function pieza(uuid: string, nombre: string, oblea: string | null, donde: string) {
  return {
    uuid,
    nombre,
    rp: 99001,
    caso_uuid: 'caso-1',
    vehiculo: 'Volkswagen Amarok 2016',
    con_documentacion: oblea !== null,
    identificacion: oblea ?? 'RP 99001',
    habilitacion: oblea === null ? 'no_aplica' : 'habilitada',
    paso_tramite: null,
    oblea:
      oblea === null
        ? null
        : { numero: oblea, pegada: true, perdida: false, se_puede_pegar: false },
    situacion: 'en_estanteria',
    recibida: true,
    donde,
    estado_conservacion: oblea === null ? null : 'bueno',
    observacion: null,
    solo_venta_directa: false,
    fotos: 0,
  }
}
type Pieza = ReturnType<typeof pieza>

export const PIEZAS = [
  pieza('pieza-1', 'Óptica delantera izquierda', 'ZZ00000011', 'Centro · Estante 7'),
  pieza('pieza-2', 'Capot', 'ZZ00000012', 'Centro · Estante 7'),
  pieza('pieza-3', 'Butaca delantera izquierda', null, 'Centro'),
]
export const LUGARES = [
  { uuid: 'suc-centro', nombre: 'Centro' },
  { uuid: 'suc-ruta', nombre: 'Ruta' },
]
const nombreDe = (uuid: unknown) => LUGARES.find((lugar) => lugar.uuid === uuid)?.nombre ?? ''
interface Linea {
  pieza_uuid: string
  nombre: string
  rp: number
  vehiculo: string
  identificacion: string
  con_documentacion: boolean
  estado_conservacion: string | null
  origen_texto: string
  recibida: boolean | null
  diferencia_motivo: string | null
}
export const linea = (una: Pieza): Linea => ({
  pieza_uuid: una.uuid,
  nombre: una.nombre,
  rp: una.rp,
  vehiculo: una.vehiculo,
  identificacion: una.identificacion,
  con_documentacion: una.con_documentacion,
  estado_conservacion: una.estado_conservacion,
  origen_texto: una.donde,
  recibida: null,
  diferencia_motivo: null,
})

export const REMITO_QUE_LLEGA = '0198c0de-0000-7000-8000-000000000001'

export interface Remito {
  uuid: string
  numero: number | null
  etiqueta: string
  estado: string
  fecha: string
  origen: string
  destino: string
  piezas: number
  origen_uuid: string
  destino_uuid: string
  despachado_at: string | null
  recibido_at: string | null
  despacha: string | null
  recibe: string | null
  lineas: Linea[]
}

export function remito(uuid: string, origen: string, destino: string, piezas: Pieza[]): Remito {
  return {
    uuid,
    numero: null,
    etiqueta: 'En preparación',
    estado: 'armado',
    fecha: '2026-10-06T09:30:00-03:00',
    origen: nombreDe(origen),
    destino: nombreDe(destino),
    piezas: piezas.length,
    origen_uuid: origen,
    destino_uuid: destino,
    despachado_at: null,
    recibido_at: null,
    despacha: null,
    recibe: null,
    lineas: piezas.map(linea),
  }
}

export function despachar(uno: Remito, numero: number) {
  Object.assign(uno, {
    numero,
    etiqueta: `RI-${String(numero).padStart(4, '0')}`,
    estado: 'despachado',
    despachado_at: '2026-10-06T10:00:00-03:00',
    despacha: 'Depósito Prueba',
  })
  return uno
}
