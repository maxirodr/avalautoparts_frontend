export const RUTA_STOCK = '/stock'
export const rutaDePieza = (uuid: string) => `${RUTA_STOCK}/piezas/${uuid}`
/** Las piezas de un vehículo en sus grupos; desde ahí se lo parte. */
export const rutaDeVehiculo = (caso: string) => `${RUTA_STOCK}/vehiculos/${caso}`
export const RUTA_SUGERIDAS = `${RUTA_STOCK}/piezas-sugeridas`
export const rutaDeSugeridas = (caso: string) => `${RUTA_SUGERIDAS}/${caso}`
export const RUTA_DEPOSITOS = `${RUTA_STOCK}/depositos`
export const RUTA_DEPOSITO = `${RUTA_STOCK}/deposito`
export const RUTA_MOVIMIENTOS = `${RUTA_STOCK}/movimientos`
export const RUTA_REMITO_NUEVO = `${RUTA_MOVIMIENTOS}/nuevo`
export const rutaDeRemito = (uuid: string) => `${RUTA_MOVIMIENTOS}/${uuid}`
export const RUTA_EQUIVALENCIAS = `${RUTA_STOCK}/equivalencias`
export const RUTA_FALTANTES = `${RUTA_STOCK}/faltantes`
export const RUTA_COMPACTACION = `${RUTA_STOCK}/compactacion`
/** El detalle de un vehículo antes de marcarlo. */
export const rutaDeCompactar = (caso: string) => `${RUTA_COMPACTACION}/vehiculos/${caso}`
/** La lista abierta en los que esperan a un superior: a donde lleva el pedido de autorización. */
export const RUTA_ESPERAN_AUTORIZACION = `${RUTA_COMPACTACION}?ver=esperando_autorizacion`
