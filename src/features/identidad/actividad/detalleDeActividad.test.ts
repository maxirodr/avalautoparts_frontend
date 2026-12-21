import { detalleLegible } from './detalleDeActividad'

describe('detalleLegible', () => {
  it('entre antes y después cuenta solo lo que cambió', () => {
    expect(
      detalleLegible({
        antes: { nombre: 'Persona Prueba', activo: true, roles: ['Vendedor'] },
        despues: { nombre: 'Persona Prueba', activo: false, roles: ['Vendedor'] },
      }),
    ).toEqual(['Antes: Con acceso: sí', 'Después: Con acceso: no'])
  })

  it('traduce los accesos puntuales y no muestra claves internas', () => {
    expect(
      detalleLegible({
        permiso: 'Consultar el stock',
        antes: null,
        despues: { efecto: 'concede', motivo: 'Cubre el mostrador' },
        clave_rara: 'identidad.usuarios',
      }),
    ).toEqual([
      'Acceso: Consultar el stock',
      'Antes: —',
      'Después: Cambio: le suma el acceso · Motivo: Cubre el mostrador',
    ])
  })
})
