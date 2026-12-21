import { ROLES } from '../support/roles'
import { entrar, expect, test } from '../support/test'

/**
 * Ningún módulo pide autorizaciones todavía: aprobar y rechazar se cubre con la API simulada
 * (`e2e/autorizaciones.spec.ts`) hasta que Casos sume «anular un caso».
 */
test('qué pide autorización está vacío hasta que un módulo la use, y lo dice', async ({ page }) => {
  await entrar(page, ROLES.sis)
  await page.getByRole('button', { name: 'Sistema de Prueba · Centro' }).click()
  await page.getByRole('link', { name: 'Autorizaciones' }).click()
  await page.getByRole('button', { name: 'Qué pide autorización' }).click()
  await expect(page.getByText('Todavía no hay acciones que pidan autorización')).toBeVisible()
})
