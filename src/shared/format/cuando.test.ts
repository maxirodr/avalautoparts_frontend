import { cuando } from './cuando'

const ahora = new Date('2026-12-21T01:30:00Z') // 20/12 22:30 en Argentina

describe('cuando', () => {
  it('dice hoy y ayer según el día de Argentina, no el de UTC', () => {
    expect(cuando('2026-12-20T11:44:00Z', ahora)).toBe('hoy 08:44')
    expect(cuando('2026-12-21T01:00:00Z', ahora)).toBe('hoy 22:00')
    expect(cuando('2026-12-20T02:59:00Z', ahora)).toBe('ayer 23:59')
  })

  it('lo más viejo lleva la fecha', () => {
    expect(cuando('2026-10-06T10:12:00Z', ahora)).toBe('6/10/26 07:12')
  })
})
