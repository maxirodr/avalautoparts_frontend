import type { Matriz, PermisoDeMatriz, RolDeMatriz } from './matrizApi'
import { agruparPorArea, alternar, cambiosParaGuardar, celdaHabilitada } from './matrizEdicion'

function rol(uuid: string, permisos: string[], extra: Partial<RolDeMatriz> = {}): RolDeMatriz {
  return {
    uuid,
    nombre: `Rol ${uuid}`,
    area: null,
    fijo: false,
    solo_lectura: false,
    externo: false,
    activo: true,
    editable: true,
    personas: 0,
    permisos,
    ...extra,
  }
}

function permiso(clave: string, extra: Partial<PermisoDeMatriz> = {}): PermisoDeMatriz {
  return {
    clave,
    modulo: clave.split('.')[0] ?? '',
    descripcion: `Descripción de ${clave}`,
    tipo: 'escritura',
    protegido: false,
    area: 'Ventas',
    editable: true,
    ...extra,
  }
}

const vendedor = rol('a', ['casos.ver', 'ventas.crear'])
const predio = rol('b', ['casos.ver'])

describe('cambiosParaGuardar', () => {
  it('manda la columna completa solo de los roles que cambiaron', () => {
    const edicion = alternar(vendedor, 'ventas.crear', {})

    expect(cambiosParaGuardar([vendedor, predio], edicion)).toEqual([
      { uuid: 'a', permisos: ['casos.ver'] },
    ])
  })

  it('tildar y destildar lo mismo vuelve a "sin cambios"', () => {
    const ida = alternar(predio, 'stock.ver', {})
    const vuelta = alternar(predio, 'stock.ver', ida)

    expect(cambiosParaGuardar([vendedor, predio], vuelta)).toEqual([])
  })

  it('ordena los permisos de la columna para mandar siempre lo mismo', () => {
    const edicion = alternar(predio, 'aaa.ver', {})

    expect(cambiosParaGuardar([predio], edicion)).toEqual([
      { uuid: 'b', permisos: ['aaa.ver', 'casos.ver'] },
    ])
  })
})

describe('celdaHabilitada', () => {
  const matriz = (puede: boolean): Matriz => ({
    puede_tocar_protegidos: puede,
    es_administrador_general: puede,
    puede_editar: true,
    por_area: false,
    roles: [],
    permisos: [],
  })

  it('un permiso protegido solo se toca con el derecho de tocar protegidos', () => {
    const protegido = permiso('casos.complicado', { protegido: true })

    expect(celdaHabilitada(matriz(false), vendedor, protegido)).toBe(false)
    expect(celdaHabilitada(matriz(true), vendedor, protegido)).toBe(true)
  })

  it('un rol de solo lectura no puede recibir permisos de escritura', () => {
    const soloLectura = rol('c', [], { solo_lectura: true })

    expect(celdaHabilitada(matriz(true), soloLectura, permiso('ventas.crear'))).toBe(false)
    expect(
      celdaHabilitada(matriz(true), soloLectura, permiso('ventas.ver', { tipo: 'lectura' })),
    ).toBe(true)
  })

  it('respeta lo que el backend marca como no editable, en el permiso o en el rol', () => {
    expect(celdaHabilitada(matriz(true), vendedor, permiso('x.y', { editable: false }))).toBe(false)
    expect(celdaHabilitada(matriz(true), rol('d', [], { editable: false }), permiso('x.y'))).toBe(
      false,
    )
  })
})

describe('agruparPorArea', () => {
  it('agrupa por área conservando el orden del servidor', () => {
    const grupos = agruparPorArea([
      permiso('casos.ver', { area: 'Vehículos' }),
      permiso('ventas.crear', { area: 'Ventas' }),
      permiso('casos.alta', { area: 'Vehículos' }),
    ])

    expect(grupos.map((grupo) => [grupo.area, grupo.permisos.map((item) => item.clave)])).toEqual([
      ['Vehículos', ['casos.ver', 'casos.alta']],
      ['Ventas', ['ventas.crear']],
    ])
  })
})
