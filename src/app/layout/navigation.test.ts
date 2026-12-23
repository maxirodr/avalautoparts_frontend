import type { Permission } from '@/app/permissions/permission'
import { visibleNavEntries } from './navigation'

function etiquetas(
  permisos: Permission[],
  administraPersonas = false,
  accesos: string[] = [],
): string[] {
  return visibleNavEntries({
    permissions: new Set(permisos),
    administraPersonas,
    accesosDeInicio: new Set(accesos),
  }).map((entry) => entry.label)
}

describe('visibleNavEntries', () => {
  it('sin permisos especiales solo muestra Inicio', () => {
    expect(etiquetas(['ventas.crear'])).toEqual(['Inicio'])
  })

  it('cada acceso aparece con su permiso', () => {
    expect(etiquetas(['identidad.roles'])).toContain('Permisos')
    expect(etiquetas(['ventas.crear'])).not.toContain('Permisos')
  })

  it('las recepciones del día las abren Administración y quien planifica el predio', () => {
    expect(etiquetas(['casos.crear'])).toEqual(['Inicio', 'Recepciones del día'])
    expect(etiquetas(['predio.planificar'])).toEqual(['Inicio', 'Predio', 'Recepciones del día'])
  })

  it('quien solo mira el predio y el stock ve cada pantalla de lectura, y ninguna de las que cambian algo', () => {
    expect(etiquetas(['predio.consultar', 'stock.consultar_todo'])).toEqual([
      'Inicio',
      'Recepción',
      'Predio',
      'Zonas y sectores',
      'Recepciones del día',
      'Piezas sugeridas',
      'Depósitos',
    ])
  })

  it('los depósitos los ve quien arma las estanterías y quien trabaja ahí', () => {
    expect(etiquetas(['stock.configurar_deposito'])).toEqual(['Inicio', 'Depósitos'])
    expect(etiquetas(['stock.deposito'])).toEqual(['Inicio', 'Depósitos'])
  })

  it('Usuarios la ve quien administra personas, aunque no tenga el casillero', () => {
    expect(etiquetas([], true)).toContain('Usuarios')
    expect(etiquetas(['identidad.roles'], false)).not.toContain('Usuarios')
  })

  it('Permisos la ve quien administra un área, porque su inicio la trae', () => {
    expect(etiquetas([], true, ['usuarios', 'permisos'])).toContain('Permisos')
    expect(etiquetas([], true, ['usuarios'])).not.toContain('Permisos')
  })

  it('sin sesión no muestra ningún acceso', () => {
    expect(visibleNavEntries(null)).toEqual([])
  })
})
