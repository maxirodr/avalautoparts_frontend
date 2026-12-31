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

  it('quien solo consulta ve Usuarios y Permisos aunque su inicio no los traiga', () => {
    expect(etiquetas(['identidad.consultar'])).toEqual(
      expect.arrayContaining(['Usuarios', 'Permisos']),
    )
    expect(etiquetas(['stock.consultar'])).not.toContain('Usuarios')
    expect(etiquetas(['stock.consultar'])).not.toContain('Permisos')
  })

  it('cada acceso aparece con su permiso', () => {
    expect(etiquetas(['identidad.roles'])).toContain('Permisos')
    expect(etiquetas(['ventas.crear'])).not.toContain('Permisos')
  })

  it('las órdenes de desarme: cada pantalla con el permiso de su tarea', () => {
    expect(etiquetas(['ordenes.trabajar', 'ordenes.rechazar'])).toEqual([
      'Inicio',
      'Mi trabajo de hoy',
    ])
    expect(etiquetas(['ordenes.responder_consulta'])).toEqual([
      'Inicio',
      'Mi trabajo de hoy',
      'Consultas al buscador',
    ])
    expect(etiquetas(['ordenes.consultar', 'ordenes.crear', 'ordenes.ver_propias'])).toEqual([
      'Inicio',
      'Consultas al buscador',
      'Órdenes de desarme',
    ])
    expect(etiquetas(['ordenes.ver_todas', 'ordenes.reasignar'])).toEqual([
      'Inicio',
      'Consultas al buscador',
      'Órdenes de desarme',
      'Pedidos a las grúas',
      'Los más desarmados',
    ])
    expect(etiquetas(['ordenes.mover_vehiculo'])).toEqual(['Inicio', 'Pedidos a las grúas'])
    expect(etiquetas(['casos.logistica'])).toContain('Los más desarmados')
    expect(etiquetas(['casos.logistica'])).not.toContain('Pedidos a las grúas')
    expect(etiquetas(['ordenes.crear'])).toEqual(['Inicio'])
  })

  it('las equivalencias las ve quien consulta el stock y quien las arma', () => {
    expect(etiquetas(['stock.consultar'])).toEqual(['Inicio', 'Stock', 'Equivalencias'])
    expect(etiquetas(['stock.equivalencias'])).toEqual(['Inicio', 'Equivalencias'])
    expect(etiquetas(['stock.deposito'])).not.toContain('Equivalencias')
  })

  it('la compactación la ve quien marca, quien autoriza y quien registra que se lo llevaron', () => {
    expect(etiquetas(['stock.compactar'])).toEqual(['Inicio', 'Compactación'])
    expect(etiquetas(['stock.autorizar_compactacion'])).toEqual(['Inicio', 'Compactación'])
    expect(etiquetas(['predio.cambiar_ubicacion'])).toEqual([
      'Inicio',
      'Cambiar de lugar',
      'Compactación',
    ])
    expect(etiquetas(['stock.deposito'])).not.toContain('Compactación')
  })

  it('el vendedor pide urgente sin ver los trámites; el depósito ve las obleas para pegar', () => {
    expect(etiquetas(['tramites.pedir_urgente'])).toEqual(['Inicio', 'Pedir urgente'])
    expect(etiquetas(['stock.pegar_oblea'])).toEqual(['Inicio', 'Depósito', 'Obleas para pegar'])
    expect(etiquetas(['tramites.seguir'])).toEqual(['Inicio', 'Trámites', 'Obleas'])
    expect(etiquetas(['tramites.autorizar_excepcion'])).toEqual(['Inicio'])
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
      'Depósito',
      'Movimientos',
      'Faltantes',
      'Equivalencias',
      'Estanterías',
    ])
  })

  it('los depósitos los ve quien arma las estanterías y quien trabaja ahí', () => {
    expect(etiquetas(['stock.configurar_deposito'])).toEqual(['Inicio', 'Estanterías'])
    expect(etiquetas(['stock.deposito'])).toEqual(['Inicio', 'Depósito', 'Estanterías'])
  })

  it('el depósito lo abre quien recibe y ubica, quien pega obleas y quien solo mira', () => {
    const abren: Permission[] = ['stock.deposito', 'stock.pegar_oblea', 'stock.consultar_todo']
    for (const permiso of abren) expect(etiquetas([permiso])).toContain('Depósito')
    expect(etiquetas(['stock.consultar', 'stock.configurar_deposito'])).not.toContain('Depósito')
  })

  it('los movimientos entre sucursales los abre quien mueve, quien recibe en destino y quien solo mira', () => {
    const abren: Permission[] = ['stock.mover', 'stock.recibir_movimiento', 'stock.consultar_todo']
    for (const permiso of abren) expect(etiquetas([permiso])).toContain('Movimientos')
    expect(etiquetas(['stock.consultar', 'stock.deposito'])).not.toContain('Movimientos')
  })

  it('el control de faltantes lo abre quien resuelve y quien solo mira; quien registra lo hace desde la ficha', () => {
    expect(etiquetas(['stock.resolver_faltante'])).toEqual(['Inicio', 'Faltantes'])
    expect(etiquetas(['stock.consultar_todo'])).toContain('Faltantes')
    expect(etiquetas(['stock.registrar_faltante', 'stock.consultar'])).not.toContain('Faltantes')
  })

  it('Usuarios la ve quien administra personas, aunque no tenga el casillero', () => {
    expect(etiquetas([], true)).toContain('Usuarios')
    expect(etiquetas(['identidad.roles'], false)).not.toContain('Usuarios')
  })

  it('Permisos la ve quien administra un área, porque su inicio la trae', () => {
    expect(etiquetas([], true, ['usuarios', 'permisos'])).toContain('Permisos')
    expect(etiquetas([], true, ['usuarios'])).not.toContain('Permisos')
  })

  it('la importación aparece solo con su permiso, aunque se vea todo lo demás', () => {
    expect(etiquetas(['importacion.ejecutar'])).toEqual(['Inicio', 'Importación'])
    expect(etiquetas(['identidad.consultar', 'predio.consultar'])).not.toContain('Importación')
  })

  it('sin sesión no muestra ningún acceso', () => {
    expect(visibleNavEntries(null)).toEqual([])
  })
})
