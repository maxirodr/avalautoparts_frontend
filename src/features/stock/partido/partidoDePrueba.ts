import { piezaDePrueba } from '../deposito/depositoDePrueba'
import type { Estructura, VehiculoPartido } from './partidoApi'

const puesta = (uuid: string, nombre: string, donde: string) => ({
  ...piezaDePrueba,
  uuid,
  nombre,
  situacion: 'puesta',
  donde,
  oblea: null,
  identificacion: 'RP 99001',
})

/** Datos ficticios: una camioneta entera, con dos piezas puestas y una ya desarmada. */
export const vehiculoEntero: VehiculoPartido = {
  vehiculo: {
    uuid: 'caso-1',
    rp: 99001,
    dominio: 'ZZ999ZZ',
    marca: 'Volkswagen',
    modelo: 'Amarok',
    anio: 2016,
    tipo_vehiculo: 'camioneta',
    ubicacion: 'Zona A · Sector 3',
  },
  partido: false,
  lleva_cabina: true,
  estructuras: [],
  grupos: {
    sueltas: [
      puesta('pieza-motor', 'Motor semiarmado', 'En el vehículo'),
      puesta('pieza-puerta', 'Puerta delantera izquierda', 'En el vehículo'),
      { ...piezaDePrueba, uuid: 'pieza-optica', donde: 'Centro · Estante 7' },
    ],
    chasis: [],
    cabina: [],
  },
}

export const chasisDePrueba: Estructura = {
  uuid: 'parte-chasis',
  tipo: 'chasis',
  estado: 'guardada',
  rp: 99001,
  caso_uuid: 'caso-1',
  vehiculo: 'Volkswagen Amarok 2016',
  ubicacion: 'Sin ubicar',
  en_deposito: false,
  desde: null,
  piezas_puestas: 1,
  partido_at: '2026-10-06T10:00:00Z',
}

export const cabinaDePrueba: Estructura = {
  ...chasisDePrueba,
  uuid: 'parte-cabina',
  tipo: 'cabina',
  ubicacion: 'Zona B · Sector 1',
  desde: '2026-10-06T11:00:00Z',
}

export const vehiculoPartido: VehiculoPartido = {
  ...vehiculoEntero,
  vehiculo: { ...vehiculoEntero.vehiculo, ubicacion: null },
  partido: true,
  estructuras: [chasisDePrueba, cabinaDePrueba],
  grupos: {
    sueltas: [{ ...piezaDePrueba, uuid: 'pieza-optica', donde: 'Centro · Estante 7' }],
    chasis: [puesta('pieza-motor', 'Motor semiarmado', 'Chasis · Sin ubicar')],
    cabina: [puesta('pieza-puerta', 'Puerta delantera izquierda', 'Cabina · Zona B · Sector 1')],
  },
}
