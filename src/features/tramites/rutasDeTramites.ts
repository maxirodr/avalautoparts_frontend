export const RUTA_TRAMITES = '/tramites'
export const RUTA_REITERATIVOS = '/tramites/reiterativos'
export const RUTA_POR_DEFINIR = '/tramites/por-definir'
export const RUTA_URGENTE = '/tramites/pedir-urgente'
export const RUTA_OBLEAS = '/obleas'
export const RUTA_OBLEAS_PARA_PEGAR = '/obleas/para-pegar'
export const RUTA_CATALOGO = '/catalogo-de-piezas'

export const rutaDelTramite = (uuid: string) => `${RUTA_TRAMITES}/${encodeURIComponent(uuid)}`
export const rutaDeLaLista = (uuid: string) => `${rutaDelTramite(uuid)}/piezas`
export const rutaDeLaPlanilla = (uuid: string) => `${rutaDelTramite(uuid)}/planilla`
export const rutaDelAnexo = (uuid: string) => `${rutaDelTramite(uuid)}/anexo-del-ingeniero`
