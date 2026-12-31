import type { ReactElement } from 'react'
import { RequirePermission } from '@/app/guards/RequirePermission'
import type { Permission } from '@/app/permissions/permission'
import type { Perfil } from '@/features/identidad/api/perfilSchema'
import { perfilDePrueba } from '@/test/renderWithProviders'
import { PERMISO_IMPORTACION } from './rutasDeImportacion'

/** Datos inventados para las pruebas de la herramienta de importación. */
export const conPermisos = (...permisos: Permission[]): Perfil => ({ ...perfilDePrueba, permisos })
export const sistema = conPermisos(PERMISO_IMPORTACION)
export const sinElPermiso = conPermisos('stock.consultar', 'casos.ver')

/** Como la monta el router: la pantalla detrás de su permiso. */
export const conGuardia = (pantalla: ReactElement) => (
  <RequirePermission permission={PERMISO_IMPORTACION}>{pantalla}</RequirePermission>
)

export const tipoPosiciones = {
  tipo: 'posiciones_sector',
  nombre: 'Posiciones de los vehículos por sector',
  columnas: [
    { nombre: 'rp', obligatoria: true },
    { nombre: 'zona', obligatoria: true },
    { nombre: 'dominio', obligatoria: false },
  ],
  lugar: 'predio',
  lugares: [
    { uuid: 'lugar-parque', nombre: 'Predio Ficticio Norte' },
    { uuid: 'lugar-loma', nombre: 'Predio Ficticio Sur' },
  ],
  admite_desde: false,
}

export const tipoCasos = {
  tipo: 'cero4d_casos',
  nombre: 'Casos y vehículos',
  columnas: [{ nombre: 'alta 04d', obligatoria: true }],
  lugar: null,
  lugares: [],
  admite_desde: true,
}

/** La planilla que llena el buscador en el predio: sin predio ni fecha. */
export const tipoBuscador = {
  tipo: 'planilla_buscador',
  nombre: 'Planilla del buscador',
  columnas: [
    { nombre: 'rp', obligatoria: true },
    { nombre: 'pieza', obligatoria: true },
    { nombre: 'esta', obligatoria: false },
    { nombre: 'cantidad', obligatoria: false },
    { nombre: 'conservacion', obligatoria: false },
    { nombre: 'observacion', obligatoria: false },
    { nombre: 'dominio', obligatoria: false },
  ],
  lugar: null,
  lugares: [],
  admite_desde: false,
}

export const corrida = {
  uuid: 'corrida-1',
  tipo: 'posiciones_sector',
  tipo_nombre: 'Posiciones de los vehículos por sector',
  archivo: 'posiciones-norte.csv',
  hoja: null,
  lugar: 'Predio Ficticio Norte',
  desde: null,
  estado: 'con_errores',
  se_puede_confirmar: true,
  filas: { total: 3, validas: 2, rechazadas: 1, salteadas: 0, con_aviso: 0 },
  subida_at: '2026-12-29T13:00:00-03:00',
  aplicada_at: null,
  rechazos_por_motivo: { invalido_zona: 1 },
  avisos_por_motivo: [],
}

export const filaRechazada = {
  numero: 3,
  estado: 'error',
  celdas: { RP: '990001', Zona: '12', Sector: '1' },
  errores: [
    { codigo: 'invalido_zona', detalle: '"zona" no es válido: se espera la letra de la zona.' },
  ],
  avisos: [],
}

export const filaValida = {
  numero: 2,
  estado: 'valida',
  celdas: { RP: '990002', Zona: 'A', Sector: '1' },
  errores: [],
  avisos: [],
}
