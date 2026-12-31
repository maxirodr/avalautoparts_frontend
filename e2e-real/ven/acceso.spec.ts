import {
  ordenesSalvo,
  probarAccesoDelRol,
  SIN_PERMISO,
  SIN_TRAMITES,
  predioYStockSalvo,
} from '../support/accesoDelRol'
import { ROLES } from '../support/roles'
import { entrar, expect, test } from '../support/test'

// H-VEN-01: con la E2 suma las consultas al buscador y las órdenes; las señas vuelven con la E3.
probarAccesoDelRol(ROLES.ven, {
  historias: { entra: 'H-VEN-01' },
  abre: 'Consulta de stock',
  accesos: [
    'Consulta de stock',
    'Consultas al buscador',
    'Órdenes de desarme',
    'Pedir un trámite urgente',
  ],
  menu: [
    'Inicio',
    'Stock',
    'Equivalencias',
    'Consultas al buscador',
    'Órdenes de desarme',
    'Pedir urgente',
  ],
  sinPermiso: [
    ...SIN_PERMISO,
    ...predioYStockSalvo('stock', 'stock/equivalencias'),
    ...SIN_TRAMITES,
    'obleas/para-pegar',
    ...ordenesSalvo('ordenes', 'ordenes/consultas', 'ordenes/pedido'),
  ],
})

test('con la contraseña equivocada muestra el mensaje del servidor y no entra', async ({
  page,
}) => {
  await entrar(page, { ...ROLES.ven, contrasena: 'no-es-la-clave-de-e2e' })

  await expect(page.getByText('El usuario o la contraseña no son correctos.')).toBeVisible()
  await expect(page).toHaveURL(/\/entrar$/)
  await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(0)
})
