import { expect, test } from '@playwright/test'
import { perfilVendedor } from './support/fixtures'
import { simularApi } from './support/mockApi'

test.beforeEach(async ({ page }) => {
  await simularApi(page, { sesion: perfilVendedor(), alEntrar: perfilVendedor() })
})

test('abre la app con sesión y muestra la pantalla de inicio', async ({ page }) => {
  await page.goto('./')

  await expect(page).toHaveTitle('Aval Autopartes')
  await expect(page.getByRole('heading', { level: 1, name: 'Aval Autopartes' })).toBeVisible()
})

test('una dirección inexistente muestra el estado vacío con salida al inicio', async ({ page }) => {
  await page.goto('./no-existe')

  await expect(page.getByRole('heading', { name: 'No encontramos esta pantalla' })).toBeVisible()
  await page.getByRole('link', { name: 'Volver al inicio' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Aval Autopartes' })).toBeVisible()
})
