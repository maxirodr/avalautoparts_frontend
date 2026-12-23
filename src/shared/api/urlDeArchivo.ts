import { apiBaseUrl } from './config'

/** Las fotos y archivos vienen con su ruta desde la raíz de la API (`/api/v1/archivos/…`). */
export const urlDeArchivo = (ruta: string) => `${apiBaseUrl}${ruta}`
