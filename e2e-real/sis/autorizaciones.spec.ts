import { ROLES } from '../support/roles'
import { entrar, expect, test } from '../support/test'

/** Pedir, autorizar y rechazar una de verdad está en `adm/anulacion.spec.ts`. */
test('ve qué acciones piden autorización', async ({ page }) => {
  await entrar(page, ROLES.sis)
  await page.getByRole('button', { name: 'Sistema de Prueba · Centro' }).click()
  await page.getByRole('link', { name: 'Autorizaciones' }).click()
  await page.getByRole('button', { name: 'Qué pide autorización' }).click()
  await expect(page.getByRole('table', { name: 'Qué pide autorización' })).toContainText(/anula/i)
})
