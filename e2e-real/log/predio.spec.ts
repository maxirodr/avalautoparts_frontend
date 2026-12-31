import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

test(
  'lleva un vehículo de un sector a otro, y no elige uno completo',
  { tag: '@H-LOG-11' },
  async ({ page }) => {
    await entrar(page, ROLES.log)
    await enElMenu(page, 'Cambiar de lugar').click()
    await page.getByLabel('RP o patente del vehículo').fill('900006')
    await page.getByRole('button', { name: 'Buscar' }).click()
    await expect(page.getByText('Ahora está en Parque Industrial · D-2')).toBeVisible()
    await expect(page.getByRole('button', { name: /^D-1/ })).toBeDisabled()
    await page.getByRole('button', { name: /^Descarga/ }).click()
    await page.getByRole('button', { name: /^Pasarlo a/ }).click()
    await expect(page.getByText(/^Listo\. Ahora está en/)).toBeVisible()

    await page.getByRole('button', { name: 'Mover otro vehículo' }).click()
    await page.getByLabel('RP o patente del vehículo').fill('900006')
    await page.getByRole('button', { name: 'Buscar' }).click()
    await expect(page.getByText(/^Ahora está en .*Descarga/)).toBeVisible()
  },
)

test('el que todavía no llegó no se puede cambiar de lugar', async ({ page }) => {
  await entrar(page, ROLES.log)
  await enElMenu(page, 'Cambiar de lugar').click()
  await page.getByLabel('RP o patente del vehículo').fill('900005')
  await page.getByRole('button', { name: 'Buscar' }).click()
  await expect(
    page.getByText('900005 no está en el predio: primero hay que recibirlo.'),
  ).toBeVisible()
})

test('ve los depósitos, sin poder cambiarlos', async ({ page }) => {
  await entrar(page, ROLES.log)
  await enElMenu(page, 'Estanterías').click()
  await expect(page.getByRole('heading', { level: 1, name: 'Estanterías' })).toBeVisible()
  await expect(page.getByText('Ninguna ubicación guarda autopartes')).toBeVisible()
  await expect(page.getByRole('button', { name: /estantería/ })).toHaveCount(0)
})

test('no ve precios en ninguna pantalla', { tag: '@H-LOG-18' }, async ({ page }) => {
  await entrar(page, ROLES.log)
  for (const lugar of ['Cambiar de lugar', 'Estanterías']) {
    await enElMenu(page, lugar).click()
    await expect(page.getByRole('heading', { level: 1, name: lugar })).toBeVisible()
    await expect(page.getByRole('main').getByText(/precio|\$/i)).toHaveCount(0)
  }
  // Consulta el mostrador y abre la ficha de la pieza, sin precios.
  await enElMenu(page, 'Stock').click()
  await page.getByLabel('¿Qué buscan?').fill('900006')
  await page.keyboard.press('Enter')
  await expect(
    page
      .getByRole('main')
      .getByText(/Parque Industrial · /)
      .first(),
  ).toBeVisible()
  await expect(page.getByRole('main').getByText(/precio|\$/i)).toHaveCount(0)
  await page
    .getByRole('main')
    .getByRole('link')
    .filter({ hasNotText: /Volver/ })
    .first()
    .click()
  await expect(page.getByText('Ficha de la pieza')).toBeVisible()
  await expect(page.getByRole('main').getByText(/precio|\$/i)).toHaveCount(0)
})
