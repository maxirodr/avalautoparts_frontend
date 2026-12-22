import { darDeAltaCaso } from '../support/casos'
import { ROLES } from '../support/roles'
import { entrar, expect, test } from '../support/test'

test(
  'no entra a la parte económica del caso, ni por la dirección',
  { tag: ['@H-LOG-19'] },
  async ({ page, browser }) => {
    const adm = await browser.newPage()
    await entrar(adm, ROLES.adm)
    await darDeAltaCaso(adm, 'ZZ284ZZ')
    await adm.getByRole('link', { name: 'Pagos y gastos' }).click()
    await expect(adm.getByRole('button', { name: 'Cargar el costo' })).toBeVisible()
    const pagos = adm.url()
    await adm.close()

    await entrar(page, ROLES.log)
    // Entrar no espera a que termine: sin esto, ir a la dirección corta el ingreso.
    await expect(page.getByRole('button', { name: /^Depósito de Prueba/ })).toBeVisible()
    await page.goto(pagos)
    await expect(page.getByText('No tenés permiso para ver esto')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cargar el costo' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Pagos y gastos' })).toHaveCount(0)
  },
)
