import type { FiltroDeFilas } from './api/corridasApi'

const ESTADOS_DE_LA_CORRIDA: Readonly<Record<string, string>> = {
  subida: 'Subida',
  leida: 'Leída',
  previsualizada: 'En vista previa',
  validada: 'Lista para confirmar',
  aplicando: 'Cargándose',
  aplicada: 'Cargada',
  con_errores: 'Con filas para revisar',
  cancelada: 'Cancelada',
}

export const estadoDeLaCorrida = (estado: string): string =>
  ESTADOS_DE_LA_CORRIDA[estado] ?? 'En proceso'

export const NOMBRE_DEL_FILTRO: Readonly<Record<FiltroDeFilas, string>> = {
  valida: 'Entran',
  error: 'Para revisar',
  omitida: 'Salteadas',
  aplicada: 'Cargadas',
  con_aviso: 'Con aviso',
}

const ESTADOS_DE_LA_FILA: Readonly<Record<string, string>> = {
  pendiente: 'Sin leer',
  valida: 'Entra',
  aplicada: 'Cargada',
  error: 'Para revisar',
  omitida: 'Salteada',
}

export const estadoDeLaFila = (estado: string): string => ESTADOS_DE_LA_FILA[estado] ?? estado

/** Los motivos que no dependen de una columna, dichos como los diría una persona. */
const MOTIVOS: Readonly<Record<string, string>> = {
  caso_ya_cargado: 'El RP ya estaba cargado: no se tocó',
  caso_inexistente: 'El RP no está cargado: primero hay que importar los casos',
  compania_no_encontrada: 'La compañía no está cargada: el caso entró sin compañía',
  tope_superado: 'El vehículo entró en un lugar que ya estaba lleno',
  dominio_distinto: 'El dominio no coincide con el del caso',
  vehiculo_distinto: 'La marca o el modelo no coinciden con los del vehículo',
  falta_predio: 'No se eligió el predio',
  falta_deposito: 'No se eligió el depósito',
  falta_quien_confirma: 'No se sabe quién la confirmó',
  falta_rp: 'Falta el RP (o el código interno)',
  pieza_sin_equivalencia: 'La pieza no coincide con una sola del catálogo',
  tipo_stock_distinto: 'El tipo de stock no coincide con tener o no oblea',
  sin_ubicacion: 'La pieza entró sin estantería',
  sin_piezas_sugeridas:
    'El vehículo quedó ubicado sin piezas sugeridas: falta si es auto, camioneta o camión',
  oblea_de_otra_pieza: 'La oblea ya es de otra pieza: no se carga, lo decide el cliente',
  dominio_invalido: 'El dominio no es válido',
  ya_revisada: 'Una persona ya había revisado esa pieza con otro resultado: no se cambió',
  piezas_sin_cargar:
    'La planilla trae más unidades de las que el vehículo tiene cargadas: las que faltan se dan de alta desde el depósito',
  venta_no_cruza: 'La venta no coincide con ninguna pieza: quedó para resolver',
  venta_mas_de_una: 'La venta coincide con más de una pieza: quedó para resolver',
  venta_no_disponible: 'La pieza de la venta ya no está disponible: quedó para resolver',
}

/** Los motivos que nombran la columna: `falta_dominio`, `invalido_fecha`… */
const POR_COLUMNA: readonly [string, (columna: string) => string][] = [
  ['falta_', (columna) => `Falta el dato «${columna}»`],
  ['largo_', (columna) => `«${columna}» es demasiado largo`],
  ['invalido_', (columna) => `«${columna}» no es válido`],
  ['duplicada_', (columna) => `«${columna}» repetido en otra fila: no se carga ninguna`],
]

const columnaLegible = (clave: string): string =>
  clave === 'rp' ? 'RP' : clave.replaceAll('_', ' ').replace(/\brp\b/, 'RP')

/** El motivo en palabras; si no se conoce, lo explica el detalle de cada fila. */
export function motivoLegible(codigo: string): string {
  const conocido = MOTIVOS[codigo]
  if (conocido !== undefined) return conocido
  for (const [prefijo, texto] of POR_COLUMNA) {
    if (codigo.startsWith(prefijo)) return texto(columnaLegible(codigo.slice(prefijo.length)))
  }
  return 'Otro motivo: el detalle está en cada fila'
}
