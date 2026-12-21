import type { FichaDePersona, OpcionesDePersonas } from './personasApi'

/** Datos inventados para las pruebas de Usuarios. */
export const fichaDePrueba: FichaDePersona = {
  uuid: 'per-1',
  nombre: 'Persona Prueba',
  usuario: 'persona.prueba',
  email: 'persona@e2e.test',
  area: { uuid: 'area-ventas', nombre: 'Ventas' },
  roles: [{ uuid: 'rol-vendedor', nombre: 'Vendedor' }],
  sucursales: [{ uuid: 'suc-centro', nombre: 'Centro' }],
  ultimo_acceso_at: null,
  activo: true,
  editable: true,
  ajustes: [],
  permisos: ['ventas.crear'],
  administra_areas: [],
}

export const opcionesDePrueba: OpcionesDePersonas = {
  areas: [
    { uuid: 'area-ventas', nombre: 'Ventas', asignable: true },
    { uuid: 'area-predio', nombre: 'Predio', asignable: false },
  ],
  roles: [
    { uuid: 'rol-admin', nombre: 'Administrador', activo: true, asignable: false },
    { uuid: 'rol-buscador', nombre: 'Buscador', activo: true, asignable: true },
    { uuid: 'rol-externo', nombre: 'Colaborador externo', activo: false, asignable: true },
    { uuid: 'rol-vendedor', nombre: 'Vendedor', activo: true, asignable: true },
  ],
  sucursales: [
    { uuid: 'suc-centro', nombre: 'Centro' },
    { uuid: 'suc-ruta', nombre: 'Ruta' },
  ],
  permisos: [
    {
      clave: 'stock.consultar',
      descripcion: 'Consultar el stock',
      area: 'Depósito',
      protegido: false,
      ajustable: true,
    },
    {
      clave: 'ventas.crear',
      descripcion: 'Armar la venta',
      area: 'Ventas',
      protegido: false,
      ajustable: true,
    },
    {
      clave: 'casos.marcar_complicado',
      descripcion: 'Marcar «caso complicado»',
      area: 'Dirección',
      protegido: true,
      ajustable: false,
    },
  ],
  es_administrador_general: false,
}
