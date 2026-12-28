import type { CasoEnBandeja, OpcionesDeCasos, ResumenDeCasos } from './api/casosApi'
import type { Compania } from './api/companiasApi'
import type { FichaDelCaso } from './api/fichaApi'

/** Datos inventados para los tests: ni un dominio, un siniestro ni una compañía reales. */
const estado = (valor: string, etiqueta: string, color: string | null = null) => ({
  valor,
  etiqueta,
  color,
})
const compania = { uuid: 'com-1', razon_social: 'Aseguradora Ficticia' }
const titulo = { codigo: 'titulo', nombre: 'Título de propiedad' }
const factura = { codigo: 'factura_proveedor', nombre: 'Factura del proveedor' }

export const casoEnBandeja: CasoEnBandeja = {
  uuid: 'caso-1',
  rp: 4005,
  tipo_caso: { valor: 'baja_04d', etiqueta: '04D' },
  estado: estado('activo', 'Activo'),
  ultimo_movimiento: { ...estado('llegada', 'Llegó al predio'), fecha: '2026-12-10T12:00:00Z' },
  tramite: estado('blanco', 'Enviada', 'blanco'),
  donde: 'La Loma · A-2',
  vehiculo: {
    dominio: 'ZZ999ZZ',
    marca: 'Marca Ficticia',
    modelo: 'Modelo Uno',
    submodelo: null,
    anio: 2019,
  },
  numero_siniestro: 'SIN-1',
  compania,
  complicado: false,
  documentos_faltantes: [factura],
}

export const porIdentificar: CasoEnBandeja = {
  ...casoEnBandeja,
  uuid: 'caso-2',
  rp: null,
  tipo_caso: null,
  estado: estado('por_identificar', 'Por identificar'),
  ultimo_movimiento: null,
  tramite: null,
  donde: null,
  compania: null,
  numero_siniestro: null,
  vehiculo: { dominio: 'ZZ111ZZ', marca: null, modelo: null, submodelo: null, anio: null },
}

export const resumenDeCasos: ResumenDeCasos = {
  estados: { activo: 5, por_identificar: 2, anulado: 1 },
  movimientos: { llegada: 3 },
  complicados: 1,
  companias: [{ ...compania, total: 4 }],
  ubicaciones: [{ uuid: 'ubi-1', nombre: 'La Loma', total: 3 }],
}

export const opcionesDeCasos: OpcionesDeCasos = {
  tipos_caso: [
    {
      valor: 'baja_04d',
      etiqueta: '04D',
      formularios: [{ parte: 'vehiculo', etiqueta: 'Vehículo' }],
    },
    {
      valor: 'baja_04cam',
      etiqueta: '04CAM',
      formularios: [
        { parte: 'chasis', etiqueta: 'Chasis' },
        { parte: 'motor', etiqueta: 'Motor' },
      ],
    },
    { valor: 'formulario_08', etiqueta: '08', formularios: [] },
  ],
  variantes_08: [{ valor: 'recupero_robo', etiqueta: 'Recupero de robo' }],
  estados: [
    estado('por_identificar', 'Por identificar'),
    estado('activo', 'Activo'),
    estado('historico', 'Histórico'),
    estado('anulado', 'Anulado'),
  ],
  movimientos: [estado('retiro', 'Retirado'), estado('llegada', 'Llegó al predio')],
  movimientos_manuales: ['retiro'],
  estados_pago: [estado('adeuda', 'Se adeuda')],
  marcas: [{ id: 1, nombre: 'Marca Ficticia' }],
  combustibles: [{ id: 1, nombre: 'Nafta' }],
  colores: [{ id: 1, nombre: 'Gris' }],
  provincias: [{ id: 1, nombre: 'Buenos Aires' }],
  tipos_documento: [titulo, factura],
}

export const companiaDePrueba: Compania = {
  id: 1,
  ...compania,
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

export const fichaDelCaso: FichaDelCaso = {
  uuid: 'caso-1',
  rp: 4005,
  tipo_caso: { valor: 'baja_04d', etiqueta: '04D' },
  variante_08: null,
  estado: estado('activo', 'Activo'),
  fecha_alta: '2026-12-01',
  clasificacion_normativa: { etiqueta: 'Artículo 20 BIS' },
  numero_siniestro: 'SIN-1',
  compania,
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
  complicado: false,
  complicado_motivo: null,
  anulacion: null,
  documentos: [
    {
      uuid: 'doc-1',
      tipo: titulo,
      nombre: 'titulo.pdf',
      observacion: null,
      url: '/api/v1/archivos/doc-1',
      subido_por: 'Persona Prueba',
      subido_at: '2026-12-02T12:00:00Z',
    },
  ],
  documentos_faltantes: [factura],
  fotos: [
    {
      uuid: 'foto-1',
      orden: 1,
      url: '/api/v1/archivos/foto-1',
      url_miniatura: '/api/v1/archivos/foto-1/miniatura',
      url_original: '/api/v1/archivos/original-1',
      created_at: '2026-12-02T12:00:00Z',
    },
  ],
  posicion: null,
  traslados: [],
  movimientos: [
    {
      uuid: 'mov-1',
      tipo: estado('llegada', 'Llegó al predio'),
      fecha: '2026-12-10T12:00:00Z',
      comentario: null,
      por: 'Persona Prueba',
    },
  ],
  tramite: estado('blanco', 'Enviada', 'blanco'),
  donde: 'La Loma · A-2',
}
