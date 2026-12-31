import { perfilVendedor, type PerfilE2E } from './fixtures'
import { conSuPalabra } from './palabras'

/** Datos inventados de consultas y órdenes de desarme: nunca datos reales del cliente. */
export const VENDEDORA = { uuid: 'e2e-usuario-vendedor', nombre: 'Vendedora Prueba' }
export const BUSCADORA = { uuid: 'e2e-usuario-buscador', nombre: 'Buscadora Prueba' }
export const DESARMADOR = { uuid: 'e2e-usuario-desarmador', nombre: 'Desarmador Prueba' }

export const perfilCon = (
  quien: { uuid: string; nombre: string },
  permisos: string[],
): PerfilE2E => ({
  ...perfilVendedor(),
  ...quien,
  permisos,
  sucursal: { uuid: 'suc-parque', nombre: 'Parque Industrial' },
})

export const VEHICULO = {
  caso_uuid: 'caso-1',
  rp: 99001,
  marca: 'Volkswagen',
  modelo: 'Amarok',
  anio: 2016,
  donde_esta: 'Parque Industrial · D-2',
}

const pieza = (uuid: string, descripcion: string, condicion: string | null = null) => ({
  uuid,
  catalogo_uuid: `catalogo-${uuid}`,
  codigo: '0100',
  descripcion,
  condicion_entrega: condicion,
})

export const PIEZAS = {
  capot: pieza('pieza-1', 'Capot', 'SIN LA TRABA'),
  motor: pieza('pieza-motor', 'Motor semiarmado', 'SIN DESPIEZAR'),
  paragolpes: pieza('pieza-3', 'Paragolpes trasero'),
}

interface Persona {
  uuid: string
  nombre: string
}
type PiezaSimulada = (typeof PIEZAS)[keyof typeof PIEZAS]

export interface PedidoALasGruas {
  uuid: string
  estado: string
  estado_etiqueta: string
  responsable: Persona | null
  pedido_at: string
  tomado_at: string | null
}

export interface OrdenSimulada {
  uuid: string
  estado: string
  readonly estado_etiqueta: string
  abierta: boolean
  demorada: boolean
  area: string
  area_etiqueta: string
  cliente_esperando: boolean
  pieza: PiezaSimulada
  vehiculo: typeof VEHICULO
  parte: 'chasis' | 'cabina' | null
  ubicacion: string
  sucursal_retiro: string | null
  vendedor: Persona
  cliente_nombre: unknown
  dirigida_a: Persona | null
  asignada_a: Persona | null
  nota: unknown
  consulta_uuid: unknown
  esperando_autorizacion: boolean
  aviso_stock_omitido: boolean
  autorizaciones_pendientes: { tipo: string; accion: string; uuid: string }[]
  movimiento: PedidoALasGruas | null
  pedida_at: string
  en_desarme_at: string | null
  lista_at: string | null
  llego_a_sucursal_at: string | null
  rechazada_at: string | null
  rechazo: Record<string, unknown> | null
}

export function orden(
  uuid: string,
  cual: keyof typeof PIEZAS,
  cambios: Partial<Omit<OrdenSimulada, 'estado_etiqueta'>> = {},
): OrdenSimulada {
  return conSuPalabra({
    uuid,
    estado: 'pedida',
    abierta: true,
    demorada: false,
    area: 'exterior',
    area_etiqueta: 'Desarme de exterior',
    cliente_esperando: false,
    pieza: PIEZAS[cual],
    vehiculo: VEHICULO,
    parte: null,
    ubicacion: 'Parque Industrial',
    sucursal_retiro: 'Centro',
    vendedor: VENDEDORA,
    cliente_nombre: null,
    dirigida_a: null,
    asignada_a: null,
    nota: null,
    consulta_uuid: null,
    esperando_autorizacion: false,
    aviso_stock_omitido: false,
    autorizaciones_pendientes: [],
    movimiento: null,
    pedida_at: new Date(Date.now() - 40 * 60_000).toISOString(),
    en_desarme_at: null,
    lista_at: null,
    llego_a_sucursal_at: null,
    rechazada_at: null,
    rechazo: null,
    ...cambios,
  })
}

type MensajeSimulado = ReturnType<typeof mensaje>

export interface ConsultaSimulada {
  uuid: string
  estado: string
  readonly estado_etiqueta: string
  pregunta: string
  pieza: PiezaSimulada & { a_confirmar: boolean | null }
  vehiculo: typeof VEHICULO
  ubicacion: string
  vendedor: Persona
  buscador: Persona | null
  creada_at: string
  respondida_at: string | null
  minutos_de_respuesta: number | null
  cerrada_at: string | null
  orden_uuid: string | null
  mensajes: MensajeSimulado[]
}

export function consulta(
  uuid: string,
  cambios: Partial<Omit<ConsultaSimulada, 'estado_etiqueta'>> = {},
): ConsultaSimulada {
  const pregunta = '¿El capot tiene la traba? El cliente la quiere completa.'
  return conSuPalabra({
    uuid,
    estado: 'abierta',
    pregunta,
    pieza: { ...PIEZAS.capot, a_confirmar: true },
    vehiculo: VEHICULO,
    ubicacion: 'Parque Industrial',
    vendedor: VENDEDORA,
    buscador: null,
    creada_at: new Date(Date.now() - 26 * 60_000).toISOString(),
    respondida_at: null,
    minutos_de_respuesta: null,
    cerrada_at: null,
    orden_uuid: null,
    mensajes: [mensaje('mensaje-1', VENDEDORA, false, pregunta)],
    ...cambios,
  })
}

export function mensaje(
  uuid: string,
  autor: Persona,
  deBuscador: boolean,
  texto: string | null,
  conFoto = false,
) {
  return {
    uuid,
    autor,
    de_buscador: deBuscador,
    texto,
    foto: conFoto
      ? {
          uuid: 'foto-1',
          url: '/api/v1/archivos/foto-1',
          url_miniatura: '/api/v1/archivos/foto-1/miniatura',
        }
      : null,
    created_at: new Date().toISOString(),
  }
}

/** Lo que viaja en un formulario con archivo: los campos de texto y si salió la foto. */
export function formulario(body: unknown, ...campos: string[]): Record<string, unknown> {
  const texto = typeof body === 'string' ? body : ''
  const leidos: Record<string, unknown> = { conFoto: texto.includes('name="foto"') }
  for (const campo of campos) {
    const valor = new RegExp(`name="${campo}"\\r\\n\\r\\n([^\\r]*)`).exec(texto)?.[1]
    if (valor !== undefined) leidos[campo] = valor
  }
  return leidos
}

export const campo = (body: unknown, nombre: string): unknown =>
  typeof body === 'object' && body !== null ? Reflect.get(body, nombre) : undefined

/** Lo que mandó la pantalla como JSON, campo por campo. */
export const campos = (body: unknown): Record<string, unknown> =>
  typeof body === 'object' && body !== null ? { ...body } : {}
