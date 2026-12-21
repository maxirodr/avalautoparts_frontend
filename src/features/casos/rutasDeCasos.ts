export const RUTA_CASOS = '/casos'
export const RUTA_CASO_NUEVO = '/casos/nuevo'

export const rutaDelCaso = (uuid: string) => `${RUTA_CASOS}/${encodeURIComponent(uuid)}`
export const rutaDeDocumentos = (uuid: string) => `${rutaDelCaso(uuid)}/documentos`
export const rutaDeCompletar = (uuid: string) => `${rutaDelCaso(uuid)}/completar`
export const rutaDeEditar = (uuid: string) => `${rutaDelCaso(uuid)}/editar`
