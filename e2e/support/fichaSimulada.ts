export const estado = (valor: string, etiqueta: string, color: string | null = null) => ({
  valor,
  etiqueta,
  color,
})
export const COMPANIA = { uuid: 'com-1', razon_social: 'Aseguradora Ficticia' }
export const TITULO = { codigo: 'titulo', nombre: 'Título de propiedad' }
export const FACTURA = { codigo: 'factura_proveedor', nombre: 'Factura del proveedor' }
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
  posicion: object | null
  traslados: object[]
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
    posicion: null,
    traslados: [],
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
    ubicacion_inicial: null,
    comentario: null,
  }
}
export type FichaSimulada = ReturnType<typeof fichaSimulada>

export const enBandeja = (ficha: FichaSimulada) => ({
  ...ficha,
  ultimo_movimiento: null,
  vehiculo: {
    ...ficha.vehiculo,
    marca: ficha.vehiculo.marca.nombre,
    modelo: ficha.vehiculo.modelo.nombre,
  },
  estado_pago: estado('adeuda', 'Se adeuda'),
})
