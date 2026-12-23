import { fotoDePrueba } from '../../e2e/support/foto'
import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

test(
  'abre en la consulta de stock, busca por el RP y ve las piezas del vehículo',
  { tag: '@H-BUS-10' },
  async ({ page }) => {
    await entrar(page, ROLES.bus)
    // Abre ahí al entrar (lo decide su inicio), sin pasar por el menú, y la consulta responde.
    await expect(page.getByRole('heading', { level: 1, name: 'Consulta de stock' })).toBeVisible()
    await page.getByLabel('¿Qué buscan?').fill('900006')
    await page.keyboard.press('Enter')
    await expect(page.getByText(/Parque Industrial · D-2/)).toHaveCount(3)
  },
)

test(
  'confirma en una tanda las piezas del vehículo y el stock lo refleja',
  { tag: ['@H-BUS-05', '@H-BUS-07'] },
  async ({ page }) => {
    await entrar(page, ROLES.bus)
    await enElMenu(page, 'Piezas sugeridas').click()
    await page.getByRole('link', { name: /RP 900006/ }).click()
    const piezas = page.getByRole('list', { name: 'Piezas a confirmar' }).locator('> li')
    await expect(piezas).toHaveCount(2)
    await piezas.nth(0).getByRole('button', { name: 'Está', exact: true }).click()
    await piezas.nth(0).getByRole('button', { name: 'Bueno', exact: true }).click()
    await piezas.nth(0).getByLabel('Sacar foto').setInputFiles(fotoDePrueba)
    await expect(piezas.nth(0).getByText('Foto guardada.')).toBeVisible()
    await piezas.nth(1).getByRole('button', { name: 'No está' }).click()
    await page.getByRole('button', { name: 'Guardar 2 piezas de 2' }).click()
    await expect(page.getByText('No quedan piezas por confirmar')).toBeVisible()

    await enElMenu(page, 'Stock').click()
    await page.getByLabel('¿Qué buscan?').fill('900006')
    await page.keyboard.press('Enter')
    await expect(page.getByText(/Parque Industrial · D-2/)).toHaveCount(2)
    await expect(page.getByText('A confirmar')).toHaveCount(0)
  },
)
