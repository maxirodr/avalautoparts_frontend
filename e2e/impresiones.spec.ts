import { expect, test } from '@playwright/test'
import { manejadoresDeCasos } from './support/casosSimulados'
import { fichaSimulada } from './support/fichaSimulada'
import { perfilAdministracion } from './support/fixtures'
import { simularApi } from './support/mockApi'

test('la carátula del legajo sale sola en el papel, sin el menú', async ({ page }) => {
  // La ventana de impresión es del navegador: se mira la hoja como quedaría en el papel.
  await page.addInitScript({ content: 'window.print = () => undefined' })
  const sesion = perfilAdministracion()
  const extra = manejadoresDeCasos(fichaSimulada(), [])
  await simularApi(page, { sesion, alEntrar: sesion, extra })
  await page.goto('/casos/caso-1/documentos')
  await page.getByRole('button', { name: 'Imprimir la carátula del legajo' }).click()

  const hoja = page.locator('.hoja')
  await expect(hoja).toBeHidden()
  await page.emulateMedia({ media: 'print' })
  await expect(hoja).toBeVisible()
  await expect(hoja).toContainText('RP 4012')
  await expect(hoja).toContainText('ZZ999ZZ')
  await expect(page.locator('#root')).toBeHidden()
})
