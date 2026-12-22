/** Los 12 usuarios de prueba que siembra el backend: todo módulo terminado pasa por todos. */
export const USUARIOS = [
  'administracion',
  'predio',
  'buscador',
  'vendedor',
  'deposito',
  'facturacion',
  'supervision',
  'sistema',
  'solo-lectura',
  'multirol',
  'fuera-de-horario',
  'otra-sucursal',
] as const

/** No es un usuario sembrado: la puerta lo arma cuando lo esperado lo nombra. */
export const ADMINISTRADOR_DE_AREA = 'administrador-de-area'

/** Nunca llega a tener sesión: sus llamadas directas van sin ella. */
export const FUERA_DE_HORARIO = 'fuera-de-horario'

/** Dónde trabaja cada uno, como lo siembra el backend. El que no está trabaja en todas. */
export const SUCURSAL: Record<string, string> = {
  predio: 'Parque Industrial',
  buscador: 'Parque Industrial',
  multirol: 'Parque Industrial',
  deposito: 'Ruta',
  'otra-sucursal': 'Ruta',
}
