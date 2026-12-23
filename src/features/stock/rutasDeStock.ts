export const RUTA_STOCK = '/stock'
export const rutaDePieza = (uuid: string) => `${RUTA_STOCK}/piezas/${uuid}`
export const RUTA_SUGERIDAS = `${RUTA_STOCK}/piezas-sugeridas`
export const rutaDeSugeridas = (caso: string) => `${RUTA_SUGERIDAS}/${caso}`
export const RUTA_DEPOSITOS = `${RUTA_STOCK}/depositos`
