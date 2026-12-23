export const RUTA_SIN_ENVIAR = '/sin-enviar'

/** Dónde se corrige cada tipo de carga que el servidor rechazó; sin pantalla, se reintenta. */
const CORRECCIONES: ReadonlyMap<string, (id: string) => string> = new Map([
  ['recepcion', (id: string) => `/recepcion/corregir/${id}`],
])

export const rutaParaCorregir = (tipo: string, id: string): string | null =>
  CORRECCIONES.get(tipo)?.(id) ?? null
