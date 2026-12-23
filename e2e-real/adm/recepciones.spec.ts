import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

test('controla qué entró en el día y dónde quedó', async ({ page }) => {
  await entrar(page, ROLES.adm)
  await enElMenu(page, 'Recepciones del día').click()
  const fila = page.getByRole('row').filter({ hasText: '900006' })
  await expect(fila).toContainText('Parque Industrial · D-2')
  await expect(fila).toContainText('Predio de Prueba')
  await page.getByLabel('Día').fill('2026-01-01')
  await expect(page.getByText('Ese día no entró ningún vehículo')).toBeVisible()
})
