export const RUTA_IMPORTACION = '/importacion'
export const RUTA_REGISTRO = '/importacion/corridas'
export const RUTA_VENTAS_PENDIENTES = '/importacion/ventas'
export const RUTA_DIA_DEL_CAMBIO = '/importacion/rp'
export const rutaDeLaCorrida = (uuid: string) => `${RUTA_REGISTRO}/${encodeURIComponent(uuid)}`

/** El único permiso del módulo: lo tiene de arranque el Administrador del sistema. */
export const PERMISO_IMPORTACION = 'importacion.ejecutar'
