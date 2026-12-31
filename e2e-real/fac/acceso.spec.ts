import {
  ordenesSalvo,
  probarAccesoDelRol,
  SIN_PERMISO,
  predioYStockSalvo,
} from '../support/accesoDelRol'
import { ROLES } from '../support/roles'
import { entrar, expect, test } from '../support/test'

probarAccesoDelRol(ROLES.fac, {
  abre: 'Mi día',
  accesos: [],
  menu: ['Inicio'],
  sinPermiso: [...SIN_PERMISO, ...predioYStockSalvo(), ...ordenesSalvo()],
})

test('quien no tiene la sucursal no entra en ella y sí en la suya', async ({ page }) => {
  await entrar(page, { usuario: 'otra-sucursal', sucursal: 'Centro' })

  await expect(
    page.getByText('No tenés acceso a esa sucursal. Elegí una de las tuyas.'),
  ).toBeVisible()
  await expect(page).toHaveURL(/\/entrar$/)

  await page.getByLabel('Sucursal').selectOption({ label: 'Ruta' })
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('button', { name: 'Otra Sucursal de Prueba · Ruta' })).toBeVisible()
})
