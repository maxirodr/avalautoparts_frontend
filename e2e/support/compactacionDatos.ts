/** Datos inventados de la compactación: un vehículo sin nada puesto, otro con pendientes y uno partido. */
export const LIMPIO = '11111111-1111-4111-8111-111111111111'
export const CON_PENDIENTES = '22222222-2222-4222-8222-222222222222'
export const PARTIDO = '33333333-3333-4333-8333-333333333333'
export const CABINA = '55555555-5555-4555-8555-555555555555'
const CHASIS = '44444444-4444-4444-8444-444444444444'
export const AUTORIZACION = '99999999-9999-4999-8999-999999999999'

export interface Marca {
  uuid: string
  estado: string
  via: string
  motivo: string | null
  autorizacion_uuid: string | null
}

export interface Unidad {
  caso: string
  rp: number
  vehiculo: string
  parte: 'chasis' | 'cabina' | null
  estructura: string | null
  donde: string
  puestas: { uuid: string; nombre: string; estado_comercial: string; con_orden_abierta: boolean }[]
  pendientes: string[]
  marca: Marca | null
}

export const pieza = (
  uuid: string,
  nombre: string,
  rp: number,
  situacion: string,
  donde: string,
) => ({
  uuid,
  nombre,
  rp,
  caso_uuid: null,
  vehiculo: null,
  con_documentacion: false,
  identificacion: `RP ${String(rp)}`,
  habilitacion: 'no_aplica',
  paso_tramite: null,
  oblea: null,
  situacion,
  recibida: situacion !== 'puesta',
  donde,
  estado_conservacion: null,
  observacion: null,
  solo_venta_directa: false,
  fotos: 0,
})

export const unidadesDePrueba = (): Unidad[] => [
  {
    caso: LIMPIO,
    rp: 99001,
    vehiculo: 'Volkswagen Amarok 2016',
    parte: null,
    estructura: null,
    donde: 'Zona A · Sector 3',
    puestas: [],
    pendientes: [],
    marca: null,
  },
  {
    caso: CON_PENDIENTES,
    rp: 99002,
    vehiculo: 'Ford Ranger 2014',
    parte: null,
    estructura: null,
    donde: 'Zona B · Sector 1',
    puestas: [
      {
        uuid: 'p-capot',
        nombre: 'Capot',
        estado_comercial: 'reservada',
        con_orden_abierta: false,
      },
      {
        uuid: 'p-motor',
        nombre: 'Motor semiarmado',
        estado_comercial: 'disponible',
        con_orden_abierta: true,
      },
    ],
    pendientes: [
      'Tiene 1 pieza puesta que está señada, comprometida o vendida.',
      'Tiene 1 orden de desarme abierta.',
    ],
    marca: null,
  },
  ...(['chasis', 'cabina'] as const).map((parte) => ({
    caso: PARTIDO,
    rp: 99003,
    vehiculo: 'Toyota Hilux 2012',
    parte,
    estructura: parte === 'chasis' ? CHASIS : CABINA,
    donde: parte === 'chasis' ? 'Zona C · Sector 2' : 'Centro · Al fondo',
    puestas: [],
    pendientes: [],
    marca: null,
  })),
]
