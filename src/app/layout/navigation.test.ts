import { NAV_ENTRIES, visibleNavEntries, type NavEntry } from './navigation'

const entries: NavEntry[] = [
  { to: '/', label: 'Inicio', permission: null },
  { to: '/permisos', label: 'Permisos', permission: 'identidad.roles' },
  { to: '/ventas', label: 'Ventas', permission: 'ventas.ver' },
]

describe('visibleNavEntries', () => {
  it('muestra solo los accesos que el usuario puede usar', () => {
    const visibles = visibleNavEntries(entries, {
      status: 'authenticated',
      permissions: new Set(['ventas.ver']),
    })

    expect(visibles.map((entry) => entry.label)).toEqual(['Inicio', 'Ventas'])
  })

  it('sin sesión no muestra ningún acceso', () => {
    expect(visibleNavEntries(entries, { status: 'anonymous' })).toEqual([])
    expect(visibleNavEntries(entries, { status: 'loading' })).toEqual([])
  })

  it('el menú real siempre tiene Inicio para cualquiera con sesión', () => {
    const visibles = visibleNavEntries(NAV_ENTRIES, {
      status: 'authenticated',
      permissions: new Set(),
    })
    expect(visibles.map((entry) => entry.label)).toContain('Inicio')
  })
})
