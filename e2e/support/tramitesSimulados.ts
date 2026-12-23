import type { Route } from '@playwright/test'
import { perfilVendedor, type PerfilE2E } from './fixtures'
import { responder } from './mockApi'

/** Una baja inventada que avanza como en el servidor: lo que hace un paso se ve en el siguiente. */
export function perfilAdministracion(): PerfilE2E {
  return {
    ...perfilVendedor(),
    uuid: 'e2e-usuario-administracion',
    nombre: 'Administración Prueba',
    usuario: 'administracion.prueba',
    permisos: [
      'casos.documentos',
      'tramites.catalogo',
      'tramites.finalizar',
      'tramites.gestionar',
      'tramites.importar',
      'tramites.obleas',
    ],
  }
}

const vehiculo = { rp: 100, dominio: 'ZZ999ZZ', marca: 'Marca', modelo: 'Modelo', anio: 2020 }
const ETIQUETA = {
  lista_congelada: 'Lista presentada',
  enviado: 'Enviado al ente',
  finalizado: 'Finalizado',
}
type Estado = keyof typeof ETIQUETA

type Manejador = (route: Route, body: unknown) => Promise<void>

export function manejadoresDeTramites(): Record<string, Manejador> {
  let estado: Estado = 'lista_congelada'
  let planillaSubida = false
  let cargada = false

  const comun = () => ({
    uuid: 'tra-1',
    circuito: 'fisica_04d',
    estado,
    estado_etiqueta: ETIQUETA[estado],
    semaforo: estado === 'lista_congelada' ? 'rojo' : 'blanco',
    semaforo_etiqueta: ETIQUETA[estado],
    fecha_fin_tramite: null,
    dias_para_vencer: null,
    reenvios: 0,
  })
  const ficha = () => ({
    ...comun(),
    caso: { uuid: 'caso-1', ...vehiculo },
    documentacion_en_bahia_at: '2026-10-01T12:00:00Z',
    enviado_at: estado === 'lista_congelada' ? null : '2026-10-02T12:00:00Z',
    finalizado_at: estado === 'finalizado' ? '2026-10-06T12:00:00Z' : null,
    rechazo_motivo: null,
    reenvio_propuesto: false,
    correo_registro: null,
    ultimo_reenvio: null,
    papeles: [],
    ingeniero: {
      hace_falta: false,
      anexo_emitido_at: null,
      anexo_desactualizado: false,
      papeles: [],
      completa: false,
    },
    lista: {
      congelada_at: '2026-10-01T12:00:00Z',
      armada_por: null,
      codigo_inscripcion: null,
      piezas: [],
    },
    historia: [],
  })
  const planilla = () => ({
    uuid: 'pla-1',
    estado: cargada ? 'aplicada' : 'leida',
    piezas: 1,
    avisos: [],
    archivo_uuid: 'arc-1',
    nombre: 'planilla-inventada.pdf',
    subida_at: '2026-10-03T12:00:00Z',
    subida_por: 'Administración Prueba',
    cargada_at: null,
    tramite_uuid: 'tra-1',
    se_puede_cargar: true,
    falta_constancia_ingeniero: true,
    diferencias_con_la_ficha: [],
    totales: { listos: 1, a_revisar: 0, con_error: 0, cargados: cargada ? 1 : 0 },
    renglones: [
      {
        fila: 1,
        descripcion: 'PUERTA INVENTADA',
        numero: 'AB00000001',
        pieza: { pieza_uuid: 'pie-1', codigo: '001', descripcion: 'Puerta inventada' },
        grupo: 'listo',
        detalle: null,
        cargado: cargada,
        sugerencias: [],
      },
    ],
    declaradas_que_no_vinieron: [],
  })
  const dato = (route: Route, data: unknown, message: string | null = null) =>
    responder(route, 200, { data, message, errors: null })
  const pagina = (route: Route, data: unknown[]) =>
    responder(route, 200, {
      data,
      meta: { current_page: 1, per_page: 25, total: data.length, last_page: 1 },
    })

  return {
    'GET /tramites/bandeja': (route) =>
      pagina(route, [
        {
          ...comun(),
          vehiculo: { caso_uuid: 'caso-1', ...vehiculo },
          dias_en_el_estado: 3,
          documentacion_en_bahia: true,
          en_deposito: true,
          en_camino: false,
          urgente: false,
        },
      ]),
    'GET /tramites/bandeja/totales': (route) =>
      dato(route, {
        colas: {
          por_enviar: 1,
          esperando_aprobacion: 0,
          por_vencer: 0,
          finalizar: 0,
          en_camino: 0,
          puede_esperar: 0,
          finalizadas: 0,
        },
        reiterativos: 0,
        en_camino_alcanza_con: 5,
      }),
    'GET /tramites/tra-1': (route) => dato(route, ficha()),
    'POST /tramites/tra-1/enviar': (route) => {
      estado = 'enviado'
      return dato(route, ficha(), 'El envío quedó registrado.')
    },
    'POST /tramites/tra-1/finalizar': (route) => {
      estado = 'finalizado'
      return dato(route, ficha(), 'El trámite quedó finalizado.')
    },
    'GET /tramites/tra-1/planillas': (route) => dato(route, planillaSubida ? [planilla()] : []),
    'POST /tramites/tra-1/planillas': (route) => {
      planillaSubida = true
      return dato(route, planilla(), 'La planilla se leyó completa.')
    },
    'GET /tramites/planillas/pla-1': (route) => dato(route, planilla()),
    'POST /tramites/planillas/pla-1/cargar': (route, body) => {
      if (JSON.stringify(body) !== '{"confirmar":true}') {
        const detalle = 'Falta la constancia del ingeniero.'
        return responder(route, 409, {
          data: null,
          message: detalle,
          errors: { confirmacion: { tipo: 'falta_constancia', detalle } },
        })
      }
      cargada = true
      return dato(route, planilla(), 'Se cargó 1 oblea.')
    },
  }
}
