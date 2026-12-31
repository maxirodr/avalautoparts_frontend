import type { Deposito } from '../depositos/depositosApi'
import type { PiezaDeDeposito } from './depositoApi'

/** Datos ficticios para las pruebas del depósito. */
export const piezaDePrueba: PiezaDeDeposito = {
  uuid: 'pieza-1',
  nombre: 'Óptica delantera izquierda',
  rp: 99001,
  caso_uuid: 'caso-1',
  vehiculo: 'Volkswagen Amarok 2016',
  con_documentacion: true,
  identificacion: 'ZZ00000011',
  habilitacion: 'autorizada',
  paso_tramite: 'Finalizado',
  oblea: { numero: 'ZZ00000011', pegada: false, perdida: false, se_puede_pegar: true },
  situacion: 'desarmada',
  recibida: false,
  donde: null,
  estado_conservacion: null,
  observacion: null,
  solo_venta_directa: false,
  fotos: 0,
}

export const otraPiezaDePrueba: PiezaDeDeposito = {
  ...piezaDePrueba,
  uuid: 'pieza-2',
  nombre: 'Capot',
  identificacion: 'ZZ00000012',
  oblea: { numero: 'ZZ00000012', pegada: false, perdida: false, se_puede_pegar: true },
}

const estanteria = {
  uuid: 'est-1',
  nombre: 'Estante 7',
  tipo: 'estanteria',
  capacidad: 1,
  ocupadas: 1,
  libres: 0,
  activo: true,
}

/** El mismo lugar que la sucursal de `perfilDePrueba`: es el depósito de la sesión. */
export const depositoDePrueba: Deposito = {
  uuid: 'suc-centro',
  nombre: 'Centro',
  estanterias: [
    estanteria,
    {
      ...estanteria,
      uuid: 'est-2',
      nombre: 'Al fondo',
      capacidad: null,
      ocupadas: 3,
      libres: null,
    },
    { ...estanteria, uuid: 'est-3', nombre: 'La vieja', activo: false },
  ],
}

/** Lo que el servidor contesta cuando lo rechaza una regla del negocio. */
export const REGLA_OBLEA_AJENA = {
  message: 'Esa oblea no es la que el ente le asignó a esta pieza.',
  errors: { regla: 'oblea_no_es_de_la_pieza' },
}
