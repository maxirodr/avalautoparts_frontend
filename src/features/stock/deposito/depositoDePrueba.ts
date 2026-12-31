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
  donde: 'Ruta',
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

/** Lo que el servidor manda para dar de alta una pieza de ese vehículo. */
export const opcionesDeAltaDePrueba = {
  caso_uuid: 'caso-1',
  rp: 99001,
  vehiculo: 'Volkswagen Amarok 2016',
  piezas: [
    { uuid: 'cat-1', nombre: 'Capot', codigo: '001', con_documentacion: true, en_stock: 1 },
    {
      uuid: 'cat-2',
      nombre: 'Butaca delantera izquierda',
      codigo: null,
      con_documentacion: false,
      en_stock: 0,
    },
  ],
  estados: [
    { valor: 'muy_bueno', etiqueta: 'Muy bueno' },
    { valor: 'bueno', etiqueta: 'Bueno' },
    { valor: 'regular', etiqueta: 'Regular' },
    { valor: 'malo', etiqueta: 'Malo' },
  ],
}

export const REGLA_PIEZA_YA_EN_STOCK = {
  message: 'Ese vehículo ya tiene esa pieza con documentación en el stock: recibila desde su lote.',
  errors: { regla: 'pieza_ya_en_stock' },
}
