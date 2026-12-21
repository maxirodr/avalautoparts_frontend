/** Un rol de la puerta: su carpeta de specs, su sufijo de base y sus puertos (plan de pruebas §4.2). */
export interface RolDePrueba {
  slug: string
  usuario: string
  /** El nombre con el que lo siembra el backend. */
  nombre: string
  sucursal: string
}

export const ROLES = {
  adm: rol('adm', 'administracion', 'Administración de Prueba', 'Centro'),
  pre: rol('pre', 'predio', 'Predio de Prueba', 'Parque Industrial'),
  bus: rol('bus', 'buscador', 'Buscador de Prueba', 'Parque Industrial'),
  ven: rol('ven', 'vendedor', 'Vendedor de Prueba', 'Centro'),
  log: rol('log', 'deposito', 'Depósito de Prueba', 'Ruta'),
  fac: rol('fac', 'facturacion', 'Facturación de Prueba', 'Centro'),
  sup: rol('sup', 'supervision', 'Supervisión de Prueba', 'Centro'),
  sis: rol('sis', 'sistema', 'Sistema de Prueba', 'Centro'),
} as const

function rol(slug: string, usuario: string, nombre: string, sucursal: string): RolDePrueba {
  return { slug, usuario, nombre, sucursal }
}
