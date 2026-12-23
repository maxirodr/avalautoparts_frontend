import type { Perfil } from '@/features/identidad/api/perfilSchema'
import { perfilDePrueba } from '@/test/renderWithProviders'
import type { FilaDeBandeja, TotalesDeBandeja } from './api/bandejaApi'
import type { Oblea, ResumenDeObleas } from './api/obleasApi'
import type { Planilla } from './api/planillasApi'
import type { Tramite } from './api/tramitesApi'

/** Datos inventados para los tests: ningún dominio, oblea ni nombre es real. */
export const administracion: Perfil = {
  ...perfilDePrueba,
  permisos: [
    'casos.documentos',
    'tramites.catalogo',
    'tramites.finalizar',
    'tramites.gestionar',
    'tramites.importar',
    'tramites.obleas',
  ],
}
/** El perfil de solo lectura: ve todo con los casilleros de lectura (seguridad.md §2). */
export const soloLectura: Perfil = {
  ...perfilDePrueba,
  permisos: ['tramites.consultar', 'casos.ver', 'panel.ver'],
}
export const supervision: Perfil = {
  ...perfilDePrueba,
  permisos: ['tramites.autorizar_excepcion', 'tramites.seguir'],
}

const vehiculo = { rp: 100, dominio: 'ZZ999ZZ', marca: 'Marca', modelo: 'Modelo', anio: 2020 }

export const fila: FilaDeBandeja = {
  uuid: 'tra-1',
  vehiculo: { caso_uuid: 'caso-1', ...vehiculo },
  circuito: 'fisica_04d',
  estado: 'lista_congelada',
  estado_etiqueta: 'Lista presentada',
  semaforo: 'rojo',
  semaforo_etiqueta: 'Sin enviar',
  dias_en_el_estado: 3,
  documentacion_en_bahia: false,
  en_deposito: true,
  en_camino: false,
  fecha_fin_tramite: null,
  dias_para_vencer: null,
  reenvios: 0,
  urgente: true,
}

export const totales: TotalesDeBandeja = {
  colas: {
    por_enviar: 4,
    esperando_aprobacion: 2,
    por_vencer: 1,
    finalizar: 3,
    en_camino: 0,
    puede_esperar: 5,
    finalizadas: 9,
  },
  reiterativos: 2,
  en_camino_alcanza_con: 5,
}

export const tramite: Tramite = {
  uuid: 'tra-1',
  caso: { uuid: 'caso-1', ...vehiculo },
  circuito: 'fisica_04d',
  estado: 'enviado',
  estado_etiqueta: 'Enviado al ente',
  semaforo: 'blanco',
  semaforo_etiqueta: 'Enviado',
  documentacion_en_bahia_at: '2026-10-01T12:00:00Z',
  enviado_at: '2026-10-02T12:00:00Z',
  finalizado_at: null,
  rechazo_motivo: null,
  fecha_fin_tramite: null,
  dias_para_vencer: null,
  reenvio_propuesto: true,
  reenvios: 0,
  correo_registro: 'registro@e2e.test',
  ultimo_reenvio: null,
  papeles: {},
  ingeniero: {
    hace_falta: false,
    anexo_emitido_at: null,
    anexo_desactualizado: false,
    papeles: {},
    completa: false,
  },
  lista: {
    congelada_at: '2026-10-01T12:00:00Z',
    armada_por: 'Persona Prueba',
    codigo_inscripcion: 'INS-PRUEBA',
    piezas: [
      {
        pieza_uuid: 'pie-1',
        codigo: '001',
        descripcion: 'Puerta inventada',
        requiere_ingeniero: false,
        exige_numero_grabado: false,
        numero_grabado: null,
        falta_numero_grabado: false,
        numero_etiqueta: null,
        destildada: false,
      },
    ],
  },
  historia: [],
}

export const planilla: Planilla = {
  uuid: 'pla-1',
  estado: 'leida',
  piezas: 2,
  avisos: [],
  archivo_uuid: 'arc-1',
  nombre: 'planilla-inventada.pdf',
  subida_at: '2026-10-03T12:00:00Z',
  subida_por: 'Persona Prueba',
  cargada_at: null,
  tramite_uuid: 'tra-1',
  se_puede_cargar: true,
  falta_constancia_ingeniero: false,
  diferencias_con_la_ficha: [],
  totales: { listos: 1, a_revisar: 1, con_error: 0, cargados: 0 },
  renglones: [
    {
      fila: 1,
      descripcion: 'PUERTA INVENTADA',
      numero: 'AB00000001',
      pieza: { pieza_uuid: 'pie-1', codigo: '001', descripcion: 'Puerta inventada' },
      grupo: 'listo',
      detalle: null,
      cargado: false,
      sugerencias: [],
    },
    {
      fila: 2,
      descripcion: 'FARO DE PRUEBA',
      numero: 'AB00000002',
      pieza: null,
      grupo: 'a_revisar',
      detalle: 'No está claro qué pieza es',
      cargado: false,
      sugerencias: [{ pieza_uuid: 'pie-2', codigo: '002', descripcion: 'Faro inventado' }],
    },
  ],
  declaradas_que_no_vinieron: [
    { pieza_uuid: 'pie-3', codigo: '003', descripcion: 'Capot inventado' },
  ],
}

export const oblea: Oblea = {
  uuid: 'obl-1',
  numero: 'AB00000001',
  tipo: 'definitiva',
  estado: 'disponible',
  perdida_at: null,
  motivo: null,
  pieza: null,
  tramite_uuid: null,
  rp: null,
  dominio: null,
}

const cuenta = { compradas: 0, llegadas: 0, asignadas: 0, dadas_de_baja: 0, disponibles: 0 }
export const resumenDeObleas: ResumenDeObleas = {
  por_tipo: {
    definitiva: { compradas: 60, llegadas: 50, asignadas: 38, dadas_de_baja: 2, disponibles: 10 },
    provisoria: cuenta,
    historica: cuenta,
  },
  reposicion: {
    disponibles: 10,
    nivel: 45,
    reponer: true,
    meses: 6,
    vehiculos_por_mes: 3,
    piezas_por_vehiculo: 15,
  },
}

/** El servidor pregunta antes de seguir. */
export const pregunta = (detalle: string) => ({
  data: null,
  message: detalle,
  errors: { confirmacion: { tipo: 'prueba', detalle } },
})
