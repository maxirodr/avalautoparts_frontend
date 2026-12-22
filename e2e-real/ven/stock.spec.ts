import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

test(
  'contesta si la pieza está y dónde, abre su ficha y al volver la búsqueda sigue',
  { tag: '@H-VEN-02' },
  async ({ page }) => {
    await entrar(page, ROLES.ven)
    await enElMenu(page, 'Stock').click()
    await page.getByLabel('¿Qué buscan?').fill('modelo e2e 2019')
    await page.keyboard.press('Enter')

    // Las del vehículo que ya está en el predio; las de los que no llegaron no se ofrecen.
    await expect(page.getByText(/Parque Industrial · D-2/)).toHaveCount(3)
    await expect(page.getByText('A confirmar')).toHaveCount(2)
    await expect(page.getByText(/precio|\$/i)).toHaveCount(0)

    await page
      .getByRole('main')
      .getByRole('link')
      .filter({ hasNotText: /Volver/ })
      .first()
      .click()
    await expect(page.getByText('Ficha de la pieza')).toBeVisible()
    await expect(page.getByText('RP 900006')).toBeVisible()
    await expect(page.getByText(/ZZ906ZZ/)).toBeVisible()
    await expect(page.getByRole('region', { name: 'Su historia' })).toBeVisible()
    await page.goBack()
    await expect(page.getByText(/Parque Industrial · D-2/)).toHaveCount(3)
  },
)

test('lo que no está en el stock lo dice', async ({ page }) => {
  await entrar(page, ROLES.ven)
  await enElMenu(page, 'Stock').click()
  await page.getByLabel('¿Qué buscan?').fill('RP 999999')
  await page.keyboard.press('Enter')
  await expect(page.getByText('No está en el stock')).toBeVisible()
})
