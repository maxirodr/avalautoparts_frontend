import { expect, test } from '@playwright/test'
import { manejadoresDel08 } from './support/casos08Simulados'
import { manejadoresDeCasos } from './support/casosSimulados'
import { fichaSimulada } from './support/fichaSimulada'
import { perfilAdministracion } from './support/fixtures'
import { simularApi } from './support/mockApi'

test('transfiere un 08 a nombre de Aval y aparece el trámite impositivo', async ({ page }) => {
  const sesion = perfilAdministracion()
  const extra = { ...manejadoresDeCasos(fichaSimulada(), []), ...manejadoresDel08() }
  await simularApi(page, { sesion, alEntrar: sesion, extra })

  await page.goto('/circuito-del-08')
  await page.getByRole('link', { name: '4012' }).click()
  await expect(page.getByText('Se cumplió la espera:')).toBeVisible()
  await page.getByRole('button', { name: 'Registrar una transferencia' }).click()
  const ventana = page.getByRole('dialog')
  await expect(ventana.getByLabel('A nombre de quién queda')).toHaveValue('a_aval')
  await ventana.getByLabel('Registro').fill('Registro nuevo')
  await ventana.getByLabel('Provincia').selectOption({ index: 1 })
  await ventana.getByLabel('Quién cobra la patente').selectOption('Provincia')
  await ventana.getByLabel('Fecha').fill('2026-12-18')
  await ventana
    .getByLabel('Título (PDF o foto)')
    .setInputFiles({ name: 'titulo.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF') })
  await ventana.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('La transferencia quedó registrada.')).toBeVisible()
  await expect(page.getByRole('table', { name: 'Trámites impositivos' })).toContainText('Sin hacer')
})
