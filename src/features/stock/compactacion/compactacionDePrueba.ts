import { piezaDePrueba } from '../deposito/depositoDePrueba'
import type {
  Compactacion,
  DetalleDeCompactacion,
  PiezaPuesta,
  Unidad,
  UnidadConDetalle,
} from './compactacionApi'

/** Datos ficticios: un vehículo dado de baja al que no le queda nada puesto ni pendiente. */
export const candidatoLimpio: Unidad = {
  caso_uuid: 'caso-1',
  rp: 99001,
  dominio: 'ZZ999ZZ',
  vehiculo: 'Volkswagen Amarok 2016',
  parte: null,
  estructura_uuid: null,
  donde_esta: 'Zona A · Sector 3',
  piezas: {
    cargadas: 42,
    pedidas: 31,
    vendidas: 30,
    en_deposito: 11,
    en_el_vehiculo: 0,
    faltantes: 1,
  },
  controles: {
    dado_de_baja: true,
    tramite_finalizado: true,
    piezas_comprometidas: 0,
    ordenes_abiertas: 0,
    pendientes: [],
    pide_autorizacion: false,
    pide_confirmacion_y_motivo: false,
  },
  compactacion: null,
}

const puesta = (uuid: string, nombre: string, resto: Partial<PiezaPuesta> = {}): PiezaPuesta => ({
  ...piezaDePrueba,
  uuid,
  nombre,
  situacion: 'puesta',
  donde: 'En el vehículo',
  oblea: null,
  identificacion: 'RP 99002',
  estado_comercial: 'disponible',
  con_orden_abierta: false,
  ...resto,
})

/** Otro, con dos piezas puestas: una señada y otra con una orden abierta. Marcarlo pide autorización. */
export const candidatoConPendientes: UnidadConDetalle = {
  ...candidatoLimpio,
  caso_uuid: 'caso-2',
  rp: 99002,
  dominio: 'YY888YY',
  vehiculo: 'Ford Ranger 2014',
  donde_esta: 'Zona B · Sector 1',
  piezas: {
    cargadas: 20,
    pedidas: 6,
    vendidas: 4,
    en_deposito: 3,
    en_el_vehiculo: 2,
    faltantes: 0,
  },
  controles: {
    dado_de_baja: true,
    tramite_finalizado: true,
    piezas_comprometidas: 1,
    ordenes_abiertas: 1,
    pendientes: [
      'Tiene 1 pieza puesta que está señada, comprometida o vendida.',
      'Tiene 1 orden de desarme abierta.',
    ],
    pide_autorizacion: true,
    pide_confirmacion_y_motivo: true,
  },
  sigue_puesto: [
    puesta('pieza-capot', 'Capot', { estado_comercial: 'reservada' }),
    puesta('pieza-motor', 'Motor semiarmado', { con_orden_abierta: true }),
  ],
}

export const marca: Compactacion = {
  uuid: 'compactacion-1',
  estado: 'marcada',
  via: 'lista',
  motivo: null,
  autorizacion_uuid: null,
  motivo_no_autorizada: null,
  marcada_at: '2026-12-30T10:00:00-03:00',
  retirado_at: null,
  ocupa_su_lugar: true,
}

export const marcaEsperando: Compactacion = {
  ...marca,
  uuid: 'compactacion-2',
  estado: 'esperando_autorizacion',
  motivo: 'No vale la pena desarmarlo',
  autorizacion_uuid: 'autorizacion-1',
  marcada_at: null,
}

export const detalleLimpio: DetalleDeCompactacion = {
  dado_de_baja: true,
  partido: false,
  a_compactar: [{ ...candidatoLimpio, sigue_puesto: [] }],
  faltantes: [{ ...piezaDePrueba, uuid: 'pieza-falta', nombre: 'Espejo derecho', donde: 'Ruta' }],
  en_deposito: [{ ...piezaDePrueba, uuid: 'pieza-optica', donde: 'Centro · Estante 7' }],
}

export const detalleConPendientes: DetalleDeCompactacion = {
  dado_de_baja: true,
  partido: false,
  a_compactar: [candidatoConPendientes],
  faltantes: [],
  en_deposito: [],
}

/** Una camioneta partida: el chasis y la cabina se compactan por separado. */
export const detallePartido: DetalleDeCompactacion = {
  dado_de_baja: true,
  partido: true,
  a_compactar: [
    {
      ...candidatoLimpio,
      caso_uuid: 'caso-3',
      rp: 99003,
      parte: 'chasis',
      estructura_uuid: 'estructura-chasis',
      donde_esta: 'Zona C · Sector 2',
      sigue_puesto: [],
    },
    {
      ...candidatoLimpio,
      caso_uuid: 'caso-3',
      rp: 99003,
      parte: 'cabina',
      estructura_uuid: 'estructura-cabina',
      donde_esta: 'Centro · Al fondo',
      sigue_puesto: [],
    },
  ],
  faltantes: [],
  en_deposito: [],
}
