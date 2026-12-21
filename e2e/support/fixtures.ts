/** Datos inventados para los E2E: nunca datos reales del cliente. */
export const SUCURSALES = [
  { uuid: 'suc-centro', nombre: 'Centro' },
  { uuid: 'suc-ruta', nombre: 'Ruta' },
  { uuid: 'suc-parque', nombre: 'Parque Industrial' },
]

export const CLAVE_CORRECTA = 'clave-de-prueba-123'

export interface PerfilE2E {
  uuid: string
  nombre: string
  usuario: string
  email: string | null
  roles: { uuid: string; nombre: string }[]
  permisos: string[]
  sucursal: { uuid: string; nombre: string } | null
  sucursales: { uuid: string; nombre: string }[]
  turno_vence_at: string | null
  administra_personas: boolean
}

export function perfilVendedor(): PerfilE2E {
  return {
    uuid: 'e2e-usuario-vendedor',
    nombre: 'Vendedora Prueba',
    usuario: 'vendedora.prueba',
    email: 'vendedora@e2e.test',
    roles: [
      { uuid: 'rol-vendedor', nombre: 'Vendedor' },
      { uuid: 'rol-buscador', nombre: 'Buscador' },
    ],
    permisos: ['ventas.crear'],
    sucursal: SUCURSALES[0] ?? null,
    sucursales: SUCURSALES,
    turno_vence_at: null,
    administra_personas: false,
  }
}

export function perfilAdministrador(): PerfilE2E {
  return {
    ...perfilVendedor(),
    uuid: 'e2e-usuario-admin',
    nombre: 'Admin Prueba',
    usuario: 'admin.prueba',
    email: 'admin@e2e.test',
    roles: [{ uuid: 'rol-admin', nombre: 'Administrador' }],
    permisos: ['identidad.roles', 'identidad.administrar_todo'],
  }
}

export function perfilAdministracion(): PerfilE2E {
  return {
    ...perfilVendedor(),
    uuid: 'e2e-usuario-administracion',
    nombre: 'Administración Prueba',
    usuario: 'administracion.prueba',
    email: 'administracion@e2e.test',
    roles: [{ uuid: 'rol-administracion', nombre: 'Administración' }],
    permisos: [
      'casos.ver',
      'casos.crear',
      'casos.editar',
      'casos.documentos',
      'casos.companias',
      'casos.trasladar',
      'casos.anular',
      'casos.pagos',
      'casos.ver_costos',
      'casos08.gestionar',
    ],
  }
}

/** Quien organiza los movimientos: no abre los casos, solo los mueve. */
export function perfilDeposito(): PerfilE2E {
  return {
    ...perfilVendedor(),
    uuid: 'e2e-usuario-deposito',
    nombre: 'Depósito Prueba',
    usuario: 'deposito.prueba',
    email: 'deposito@e2e.test',
    roles: [{ uuid: 'rol-deposito', nombre: 'Depósito y logística' }],
    permisos: ['casos.logistica'],
  }
}
