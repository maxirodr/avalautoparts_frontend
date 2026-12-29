import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

test('no ve precios ni la parte económica del caso', { tag: '@H-PRE-18' }, async ({ page }) => {
  await entrar(page, ROLES.pre)
  for (const lugar of ['Recepción', 'Cambiar de lugar', 'Piezas sugeridas']) {
    await enElMenu(page, lugar).click()
    await expect(page.getByRole('heading', { level: 1, name: lugar })).toBeVisible()
    await expect(page.getByRole('main').getByText(/precio|\$/i)).toHaveCount(0)
  }
  await page.getByRole('link', { name: /RP 900007/ }).click()
  await expect(page.getByRole('list', { name: 'Piezas a confirmar' })).toBeVisible()
  await expect(page.getByRole('main').getByText(/precio|\$/i)).toHaveCount(0)

  // Los pagos y los casos, ni yendo por la dirección.
  for (const ruta of ['pagos', 'casos']) {
    await page.goto(`./${ruta}`)
    await expect(
      page.getByRole('heading', { name: 'No tenés permiso para ver esto' }),
    ).toBeVisible()
  }
})
