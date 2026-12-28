import { darDeAltaCaso } from '../support/casos'
import { ROLES } from '../support/roles'
import { entrar, expect, test } from '../support/test'

test(
  'decide que un 08 vuelve al circuito de baja y queda quién y cuándo',
  { tag: ['@H-SUP-23'] },
  async ({ page, browser }) => {
    const adm = await browser.newPage()
    await entrar(adm, ROLES.adm)
    await darDeAltaCaso(adm, 'ZZ283ZZ', '08')
    await adm.getByRole('link', { name: 'Ver su circuito del 08' }).click()
    await expect(adm.getByRole('heading', { level: 1, name: /^08 · RP \d+$/ })).toBeVisible()
    const expediente = adm.url()
    await adm.close()

    await entrar(page, ROLES.sup)
    // Entrar no espera a que termine: sin esto, ir a la dirección corta el ingreso.
    await expect(page.getByRole('button', { name: /^Supervisión de Prueba/ })).toBeVisible()
    await page.goto(expediente)
    await page.getByRole('button', { name: 'Vuelve a la baja' }).click()
    const ventana = page.getByRole('dialog')
    await ventana.getByLabel('Motivo').fill('La compra resultó antieconómica')
    await ventana.getByRole('button', { name: 'Sí, vuelve a la baja' }).click()
    await expect(ventana).toHaveCount(0)
    await expect(page.getByText(/^Volvió al circuito de baja el /)).toBeVisible()
    await expect(page.getByText('La compra resultó antieconómica')).toBeVisible()
    await expect(page.getByText(/Lo decidió Supervisión de Prueba\./)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Vuelve a la baja' })).toHaveCount(0)
  },
)
