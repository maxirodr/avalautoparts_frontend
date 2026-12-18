const STORAGE_KEY = 'aval:ultima-sucursal'

/** La sucursal elegida la última vez en este equipo: el login la trae preseleccionada. */
export function leerUltimaSucursal(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function recordarSucursal(uuid: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, uuid)
  } catch (error: unknown) {
    console.warn('No se pudo recordar la sucursal en este equipo.', error)
  }
}
