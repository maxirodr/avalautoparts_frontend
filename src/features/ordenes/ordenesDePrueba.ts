import type { Consulta } from './api/consultasApi'
import type { Orden, TrabajoDelDia } from './api/ordenesApi'
import type { OpcionesDelPedido, PiezaParaPedir } from './api/pedidoApi'

/** Datos ficticios para las pruebas de consultas y órdenes. */
export const vendedora = { uuid: 'usuario-prueba-1', nombre: 'Vendedora de Prueba' }
export const buscadora = { uuid: 'usuario-buscadora', nombre: 'Buscadora de Prueba' }
export const desarmador = { uuid: 'usuario-desarmador', nombre: 'Desarmador de Prueba' }

const vehiculo = {
  caso_uuid: 'caso-1',
  rp: 99001,
  marca: 'Volkswagen',
  modelo: 'Amarok',
  anio: 2016,
  donde_esta: 'Parque Industrial · D-2',
}

const estereo = {
  uuid: 'pieza-1',
  catalogo_uuid: 'catalogo-1',
  codigo: '0410',
  descripcion: 'Estéreo',
  condicion_entrega: null,
}

export const consultaDePrueba: Consulta = {
  uuid: 'consulta-1',
  estado: 'abierta',
  pregunta: 'Un cliente pregunta por el estéreo. ¿Está y en qué estado?',
  pieza: { ...estereo, a_confirmar: true },
  vehiculo,
  ubicacion: 'Parque Industrial',
  vendedor: vendedora,
  buscador: null,
  creada_at: '2026-12-30T09:02:00-03:00',
  respondida_at: null,
  minutos_de_respuesta: null,
  cerrada_at: null,
  orden_uuid: null,
  mensajes: [
    {
      uuid: 'mensaje-1',
      autor: vendedora,
      de_buscador: false,
      texto: 'Un cliente pregunta por el estéreo. ¿Está y en qué estado?',
      foto: null,
      created_at: '2026-12-30T09:02:00-03:00',
    },
  ],
}

export const consultaRespondida: Consulta = {
  ...consultaDePrueba,
  estado: 'respondida',
  pieza: { ...estereo, a_confirmar: false },
  buscador: buscadora,
  respondida_at: '2026-12-30T09:28:00-03:00',
  minutos_de_respuesta: 26,
  mensajes: [
    ...(consultaDePrueba.mensajes ?? []),
    {
      uuid: 'mensaje-2',
      autor: buscadora,
      de_buscador: true,
      texto: 'Está y funciona. Le falta la perilla del volumen.',
      foto: {
        uuid: 'foto-1',
        url: '/api/v1/archivos/foto-1',
        url_miniatura: '/api/v1/archivos/foto-1/miniatura',
      },
      created_at: '2026-12-30T09:28:00-03:00',
    },
  ],
}

export const ordenDePrueba: Orden = {
  uuid: 'orden-1',
  estado: 'pedida',
  abierta: true,
  demorada: false,
  area: 'exterior',
  area_etiqueta: 'Desarme de exterior',
  cliente_esperando: true,
  pieza: {
    uuid: 'pieza-2',
    catalogo_uuid: 'catalogo-2',
    codigo: '0120',
    descripcion: 'Capot',
    condicion_entrega: 'SIN LA TRABA',
  },
  vehiculo,
  ubicacion: 'Parque Industrial',
  sucursal_retiro: 'Centro',
  vendedor: vendedora,
  cliente_nombre: 'Taller de Prueba',
  dirigida_a: null,
  asignada_a: null,
  nota: 'La quiere completa, con el aislante.',
  consulta_uuid: null,
  esperando_autorizacion: false,
  pedida_at: '2026-12-30T09:00:00-03:00',
  en_desarme_at: null,
  lista_at: null,
  llego_a_sucursal_at: null,
  rechazada_at: null,
  rechazo: null,
}

export const ordenEnCurso: Orden = {
  ...ordenDePrueba,
  uuid: 'orden-2',
  estado: 'en_desarme',
  cliente_esperando: false,
  pieza: {
    ...ordenDePrueba.pieza,
    uuid: 'pieza-3',
    descripcion: 'Paragolpes trasero',
    condicion_entrega: null,
  },
  vehiculo: { ...vehiculo, caso_uuid: 'caso-2', rp: 99002, donde_esta: 'Parque Industrial · A-1' },
  nota: null,
  cliente_nombre: null,
  asignada_a: desarmador,
  en_desarme_at: '2026-12-30T09:30:00-03:00',
}

export const ordenRechazada: Orden = {
  ...ordenDePrueba,
  uuid: 'orden-3',
  estado: 'rechazada',
  abierta: false,
  cliente_esperando: false,
  asignada_a: desarmador,
  rechazada_at: '2026-12-30T10:00:00-03:00',
  rechazo: {
    motivo: 'rota',
    motivo_etiqueta: 'La pieza estaba rota',
    comentario: 'Está doblado en el lomo.',
    foto: null,
    corrige_stock: true,
    ajuste: 'pendiente',
    ajuste_etiqueta: 'Corrige el stock · espera aprobación',
    autorizacion_uuid: 'autorizacion-1',
  },
}

export const trabajoDePrueba: TrabajoDelDia = {
  consultas: [{ ...consultaDePrueba, mensajes: null }],
  ordenes: [ordenDePrueba],
  en_curso: [ordenEnCurso],
  cliente_esperando: 1,
  terminadas_hoy: 3,
}

export const capotParaPedir: PiezaParaPedir = {
  uuid: 'pieza-2',
  catalogo_uuid: 'catalogo-2',
  codigo: '0120',
  descripcion: 'Capot',
  condicion_entrega: 'SIN LA TRABA',
  area: 'exterior',
  area_etiqueta: 'Desarme de exterior',
  se_desarma_ahi: true,
  a_confirmar: false,
  con_documentacion: false,
  necesita_autorizacion: false,
  ya_pedida: false,
  pedible: true,
  motivo_no_pedible: null,
}

export const motorParaPedir: PiezaParaPedir = {
  ...capotParaPedir,
  uuid: 'pieza-4',
  catalogo_uuid: 'catalogo-4',
  codigo: '0200',
  descripcion: 'Motor semiarmado',
  condicion_entrega: 'SIN DESPIEZAR',
  area: 'interior',
  area_etiqueta: 'Desarme de interior',
  se_desarma_ahi: false,
  a_confirmar: true,
  con_documentacion: true,
  necesita_autorizacion: true,
}

export const opcionesDePrueba: OpcionesDelPedido = {
  vehiculo: { caso_uuid: 'caso-1', rp: 99001, marca: 'Volkswagen', modelo: 'Amarok', anio: 2016 },
  donde_esta: 'Parque Industrial · D-2',
  ubicacion: 'Parque Industrial',
  bloqueo: null,
  piezas: [capotParaPedir, motorParaPedir],
  cliente_esperando: { usadas: 2, limite: 3 },
  sucursales_retiro: [
    { uuid: 'suc-centro', nombre: 'Centro' },
    { uuid: 'suc-ruta', nombre: 'Ruta' },
  ],
  sucursal_retiro_uuid: 'suc-centro',
  personas: [desarmador],
}
