import type { Route } from '@playwright/test'
import { responder } from './mockApi'

const estado = (valor: string, etiqueta: string, color: string | null = null) => ({
  valor,
  etiqueta,
  color,
})
const COMPANIA = { uuid: 'com-1', razon_social: 'Aseguradora Ficticia' }
const TITULO = { codigo: 'titulo', nombre: 'Título de propiedad' }
const FACTURA = { codigo: 'factura_proveedor', nombre: 'Factura del proveedor' }
/** Un punto gris de 1×1: alcanza para que las fotos se vean cargadas. */
const PUNTO = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mM8c+bMfwAGgQL+Zc1V0wAAAABJRU5ErkJggg==',
  'base64',
)

interface Estado {
  valor: string
  etiqueta: string
  color: string | null
}

/** Lo que va cambiando a medida que se usa la ficha. */
interface LoQueCambia {
  complicado: boolean
  complicado_motivo: string | null
  anulacion: { pedido: string | null; motivo: string | null; anulado_at: string | null } | null
  documentos: object[]
  documentos_faltantes: { codigo: string; nombre: string }[]
  fotos: object[]
  movimientos: object[]
  tramite: Estado | null
  donde: string | null
}

export function fichaSimulada() {
  const loQueCambia: LoQueCambia = {
    complicado: false,
    complicado_motivo: null,
    anulacion: null,
    documentos: [],
    documentos_faltantes: [TITULO, FACTURA],
    fotos: [],
    movimientos: [],
    tramite: estado('rojo', 'Sin enviar', 'rojo'),
    donde: null,
  }
  return {
    ...loQueCambia,
    uuid: 'caso-1',
    rp: 4012,
    tipo_caso: { valor: 'baja_04d', etiqueta: '04D' },
    variante_08: null,
    estado: estado('activo', 'Activo'),
    fecha_alta: '2026-12-21',
    clasificacion_normativa: { valor: 'art_20_bis', etiqueta: 'Artículo 20 BIS' },
    numero_siniestro: 'SIN-1',
    compania: COMPANIA,
    tramitador: { uuid: 'tra-1', nombre: 'Tramitador Ficticio', email: 'tramitador@e2e.test' },
    vehiculo: {
      dominio: 'ZZ999ZZ',
      marca: { id: 1, nombre: 'Marca Ficticia' },
      modelo: { id: 10, nombre: 'Modelo Uno' },
      submodelo: null,
      anio: 2019,
      tipo_vehiculo: 'auto',
      combustible: { id: 1, nombre: 'Nafta' },
      tiene_gnc: false,
      color: null,
      marca_motor: null,
      numero_motor: null,
      marca_chasis: null,
      numero_chasis: null,
    },
    formularios: [],
    piezas_pedidas: [],
    retiro: { provincia: null, localidad: null, datos: null },
    comentario: null,
  }
}
export type FichaSimulada = ReturnType<typeof fichaSimulada>

const enBandeja = (ficha: FichaSimulada) => ({
  ...ficha,
  ultimo_movimiento: null,
  vehiculo: {
    ...ficha.vehiculo,
    marca: ficha.vehiculo.marca.nombre,
    modelo: ficha.vehiculo.modelo.nombre,
  },
  estado_pago: estado('adeuda', 'Se adeuda'),
})

const OPCIONES = {
  tipos_caso: [
    {
      valor: 'baja_04d',
      etiqueta: '04D',
      formularios: [{ parte: 'vehiculo', etiqueta: 'Vehículo' }],
    },
    { valor: 'formulario_08', etiqueta: '08', formularios: [] },
  ],
  variantes_08: [{ valor: 'recupero_robo', etiqueta: 'Recupero de robo' }],
  estados: [
    estado('por_identificar', 'Por identificar'),
    estado('activo', 'Activo'),
    estado('anulado', 'Anulado'),
  ],
  movimientos: [estado('retiro', 'Retirado'), estado('llegada', 'Llegó al predio')],
  movimientos_manuales: ['documentacion_recibida', 'retiro'],
  estados_pago: [estado('adeuda', 'Se adeuda')],
  marcas: [{ id: 1, nombre: 'Marca Ficticia' }],
  combustibles: [{ id: 1, nombre: 'Nafta' }],
  colores: [{ id: 1, nombre: 'Gris' }],
  provincias: [{ id: 1, nombre: 'Buenos Aires' }],
  tipos_documento: [TITULO, FACTURA],
}

/** Una bandeja con un caso inventado; lo que se manda queda en `mandados` para verificarlo. */
export function manejadoresDeCasos(
  ficha: FichaSimulada,
  mandados: { clave: string; body: unknown }[],
) {
  const companiaEntera = {
    ...COMPANIA,
    id: 1,
    cuit: null,
    emails: [],
    telefono: null,
    direccion: null,
    costo_04c: null,
    activo: true,
    tramitadores: [
      {
        id: 1,
        uuid: 'tra-1',
        nombre: 'Tramitador Ficticio',
        email: 'tramitador@e2e.test',
        telefono: null,
        activo: true,
      },
    ],
  }
  const lista = (data: unknown[]) => (route: Route) =>
    responder(route, 200, {
      data,
      meta: { current_page: 1, per_page: 25, total: data.length, last_page: 1 },
    })
  const dato = (data: unknown) => (route: Route) => responder(route, 200, { data })
  const foto = (route: Route) => route.fulfill({ contentType: 'image/png', body: PUNTO })
  return {
    'GET /casos': (route: Route) => lista([enBandeja(ficha)])(route),
    'GET /casos/resumen': dato({
      estados: { activo: 1 },
      movimientos: { llegada: 1 },
      complicados: 0,
      companias: [{ ...COMPANIA, total: 1 }],
      ubicaciones: [{ uuid: 'ubi-1', nombre: 'La Loma', total: 0 }],
    }),
    'GET /casos/opciones': dato(OPCIONES),
    'GET /casos/rp-propuesto': dato({ rp: 4012 }),
    'GET /casos/marcas/1/modelos': dato([{ id: 10, nombre: 'Modelo Uno' }]),
    'GET /casos/companias': lista([companiaEntera]),
    'GET /casos/companias/com-1': dato(companiaEntera),
    'GET /borradores/caso_alta/nuevo': dato(null),
    'PUT /borradores/caso_alta/nuevo': dato({
      tipo: 'caso_alta',
      clave: 'nuevo',
      payload: {},
      version: 1,
    }),
    'DELETE /borradores/caso_alta/nuevo': dato(null),
    'GET /casos/caso-1': (route: Route) => responder(route, 200, { data: ficha }),
    'POST /casos': (route: Route, body: unknown) => {
      mandados.push({ clave: 'POST /casos', body })
      return responder(route, 201, { data: ficha, message: 'El caso quedó con el RP 4012.' })
    },
    'POST /casos/caso-1/documentos': (route: Route) => {
      const documento = {
        uuid: 'doc-1',
        tipo: TITULO,
        nombre: 'titulo.pdf',
        observacion: null,
        url: '/api/v1/archivos/doc-1',
        subido_por: 'Administración Prueba',
        subido_at: '2026-12-21T12:00:00Z',
      }
      ficha.documentos.push(documento)
      ficha.documentos_faltantes = [FACTURA]
      return responder(route, 201, { data: documento, message: 'El documento quedó guardado.' })
    },
    'POST /casos/caso-1/fotos': (route: Route) => {
      const nueva = {
        uuid: 'foto-1',
        orden: 1,
        url: '/api/v1/archivos/foto-1',
        url_miniatura: '/api/v1/archivos/foto-1/miniatura',
        url_original: '/api/v1/archivos/foto-1',
        created_at: '2026-12-21T12:00:00Z',
      }
      ficha.fotos.push(nueva)
      return responder(route, 201, { data: nueva, message: 'La foto quedó guardada.' })
    },
    'POST /casos/caso-1/movimientos': (route: Route, body: unknown) => {
      mandados.push({ clave: 'POST /casos/caso-1/movimientos', body })
      ficha.movimientos.push({
        uuid: 'mov-1',
        tipo: estado('retiro', 'Retirado'),
        fecha: '2026-12-21T12:00:00Z',
        comentario: null,
        origen: 'manual',
        por: 'Administración Prueba',
      })
      return responder(route, 201, { data: ficha, message: 'El movimiento quedó registrado.' })
    },
    'POST /casos/caso-1/anulacion': (route: Route, body: unknown) => {
      mandados.push({ clave: 'POST /casos/caso-1/anulacion', body })
      ficha.anulacion = { pedido: 'aut-1', motivo: null, anulado_at: null }
      return responder(route, 201, { data: ficha, message: 'La anulación quedó pedida.' })
    },
    'GET /casos/caso-1/avisos': dato([
      {
        asunto: 'Vehículo retirado',
        cuerpo: 'El ZZ999ZZ ya se retiró.',
        email: 'tramitador@e2e.test',
        estado: 'enviado',
        creado_at: '2026-12-21T12:00:00Z',
        enviado_at: '2026-12-21T12:00:05Z',
      },
    ]),
    'GET /avisos/companias/1/tramitadores': dato({
      tramitadores: [
        {
          id: 1,
          nombre: 'Tramitador Ficticio',
          email: 'tramitador@e2e.test',
          activo: true,
          avisos: [],
        },
      ],
      avisos_disponibles: [
        { tipo_aviso: 'vehiculo_retirado', nombre: 'Vehículo retirado', activo: true },
      ],
    }),
    'PUT /avisos/companias/1/tramitadores': (route: Route, body: unknown) => {
      mandados.push({ clave: 'PUT /avisos/companias/1/tramitadores', body })
      return responder(route, 200, { data: null, message: 'Quedó guardado a quién le llega.' })
    },
    'GET /avisos/companias/1/envios': lista([]),
    'GET /archivos/foto-1': foto,
    'GET /archivos/foto-1/miniatura': foto,
  }
}
