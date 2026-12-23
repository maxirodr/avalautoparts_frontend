import {
  probarAccesoDelRol,
  SIN_PERMISO,
  SIN_TRAMITES,
  predioYStockSalvo,
} from '../support/accesoDelRol'
import { ROLES } from '../support/roles'
import { entrar, expect, test } from '../support/test'

probarAccesoDelRol(ROLES.ven, {
  abre: 'Consulta de stock',
  accesos: ['Consulta de stock', 'Pedir un trámite urgente'],
  menu: ['Inicio', 'Stock', 'Pedir urgente'],
  sinPermiso: [...SIN_PERMISO, ...predioYStockSalvo('stock'), ...SIN_TRAMITES, 'obleas/para-pegar'],
})

test('con la contraseña equivocada muestra el mensaje del servidor y no entra', async ({
  page,
}) => {
  await entrar(page, { ...ROLES.ven, contrasena: 'no-es-la-clave-de-e2e' })

  await expect(page.getByText('El usuario o la contraseña no son correctos.')).toBeVisible()
  await expect(page).toHaveURL(/\/entrar$/)
  await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(0)
})
