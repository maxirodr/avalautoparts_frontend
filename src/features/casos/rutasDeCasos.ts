export const RUTA_CASOS = '/casos'
export const RUTA_CASO_NUEVO = '/casos/nuevo'

export const rutaDelCaso = (uuid: string) => `${RUTA_CASOS}/${encodeURIComponent(uuid)}`
export const rutaDeDocumentos = (uuid: string) => `${rutaDelCaso(uuid)}/documentos`
export const rutaDeCompletar = (uuid: string) => `${rutaDelCaso(uuid)}/completar`
export const rutaDeEditar = (uuid: string) => `${rutaDelCaso(uuid)}/editar`
export const rutaDeAvisosDelCaso = (uuid: string) => `${rutaDelCaso(uuid)}/avisos`

export const RUTA_COMPANIAS = '/companias'
export const rutaDeCompania = (uuid: string) => `${RUTA_COMPANIAS}/${encodeURIComponent(uuid)}`
export const rutaDeTrasladosDelCaso = (uuid: string) => `${rutaDelCaso(uuid)}/traslados`

export const RUTA_LOGISTICA = '/logistica'
export const RUTA_TRASLADOS = `${RUTA_LOGISTICA}/traslados`
export const RUTA_BATEAS = `${RUTA_LOGISTICA}/bateas`
export const RUTA_TRANSPORTES = `${RUTA_LOGISTICA}/transportes`
export const rutaDeBatea = (uuid: string) => `${RUTA_BATEAS}/${encodeURIComponent(uuid)}`

export const rutaDePagosDelCaso = (uuid: string) => `${rutaDelCaso(uuid)}/pagos`
export const RUTA_PAGOS = '/pagos'
export const RUTA_ORDENES_DE_PAGO = `${RUTA_PAGOS}/ordenes`
