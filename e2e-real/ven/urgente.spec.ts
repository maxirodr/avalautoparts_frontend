import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

test('pedir urgente un RP que no existe lo dice en el campo', async ({ page }) => {
  await entrar(page, ROLES.ven)
  await enElMenu(page, 'Pedir urgente').click()
  await page.getByLabel('RP del vehículo').fill('999999')
  await page.getByRole('button', { name: 'Pedir urgente' }).click()
  await expect(page.getByLabel('RP del vehículo')).toHaveAttribute('aria-invalid', 'true')
})
