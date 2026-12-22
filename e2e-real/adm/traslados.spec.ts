import type { Page } from '@playwright/test'
import { darDeAltaCaso } from '../support/casos'
import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

const TRANSPORTE = 'Grúas Ficticias'

async function registrar(page: Page, paso: 'salida' | 'llegada'): Promise<void> {
  const boton = `Registrar la ${paso}`
  await page.getByRole('button', { name: boton }).click()
  const ventana = page.getByRole('dialog')
  await ventana.getByRole('button', { name: boton }).click()
  await expect(ventana).toHaveCount(0)
}

test(
  'el vehículo viaja en dos tramos y la ficha dice siempre dónde está',
  { tag: ['@H-ADM-05'] },
  async ({ page }) => {
    await entrar(page, ROLES.adm)
    await darDeAltaCaso(page, 'ZZ241ZZ')
    await page.getByRole('link', { name: 'Traslados' }).click()
    await page.getByRole('button', { name: 'Emitir una orden de traslado' }).click()
    const ventana = page.getByRole('dialog')
    const lugares = ventana.getByLabel('Desde').getByRole('option')
    await expect(lugares).not.toHaveCount(1)
    const [, desde = '', parada = '', hasta = ''] = await lugares.allTextContents()
    await ventana.getByLabel('Desde').selectOption(desde)
    await ventana.getByLabel('Hasta').selectOption(hasta)
    await ventana.getByLabel('Primera parada (opcional)').selectOption(parada)
    await ventana.getByRole('button', { name: 'Emitir la orden' }).click()
    await expect(page.getByText(`${desde} → ${parada}`)).toBeVisible()

    await registrar(page, 'salida')
    await expect(page.getByText(`Está viajando de ${desde} a ${parada}`)).toBeVisible()
    await registrar(page, 'llegada')
    await expect(page.getByText(`Está parado en ${parada}`)).toBeVisible()

    await page.getByRole('button', { name: 'Sumar un tramo' }).click()
    await ventana.getByLabel('Hasta').selectOption(hasta)
    await ventana.getByRole('button', { name: 'Guardar' }).click()
    await expect(page.getByText(`${parada} → ${hasta}`)).toBeVisible()
    await registrar(page, 'salida')
    await registrar(page, 'llegada')
    await expect(page.getByText(`Está parado en ${hasta}`)).toBeVisible()
    // La orden terminó: recién ahora se puede emitir otra.
    await expect(page.getByRole('button', { name: 'Emitir una orden de traslado' })).toBeVisible()
  },
)

test(
  'Depósito y logística arma una batea con dos vehículos y el costo se reparte',
  { tag: ['@H-ADM-06', '@H-LOG-13'] },
  async ({ page, browser }) => {
    await entrar(page, ROLES.adm)
    await darDeAltaCaso(page, 'ZZ251ZZ')
    await darDeAltaCaso(page, 'ZZ252ZZ')
    await enElMenu(page, 'Logística').click()
    await page.getByRole('link', { name: 'Transportes' }).click()
    await page.getByRole('button', { name: 'Sumar un transporte' }).click()
    await page.getByRole('dialog').getByLabel('Nombre o razón social').fill(TRANSPORTE)
    await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click()
    await expect(page.getByRole('table', { name: 'Transportes' })).toContainText(TRANSPORTE)

    const log = await browser.newPage()
    await entrar(log, ROLES.log)
    await enElMenu(log, 'Logística').click()
    await log.getByRole('searchbox').fill('ZZ25')
    await log.getByRole('checkbox', { name: /ZZ251ZZ/ }).check()
    await log.getByRole('checkbox', { name: /ZZ252ZZ/ }).check()
    await log.getByRole('button', { name: 'Armar una batea con 2 vehículos' }).click()
    const ventana = log.getByRole('dialog')
    await ventana.getByLabel('Desde').selectOption({ index: 1 })
    await ventana.getByLabel('Hasta').selectOption({ index: 2 })
    await ventana.getByLabel('Transporte').selectOption(TRANSPORTE)
    await ventana.getByLabel('Costo (opcional)').fill('100.000')
    await ventana.getByRole('button', { name: 'Armar la batea' }).click()
    await expect(ventana).toHaveCount(0)

    await expect(log.getByRole('link', { name: 'Traslados en curso' })).toBeVisible()
    await log.getByRole('link', { name: 'Bateas' }).click()
    await log.getByRole('table').getByRole('link').first().click()
    const unidades = log.getByRole('table', { name: 'Vehículos de la batea' })
    await expect(unidades.getByRole('row', { name: /ZZ251ZZ/ })).toContainText('50.000')
    await expect(unidades.getByRole('row', { name: /ZZ252ZZ/ })).toContainText('50.000')
    await registrar(log, 'salida')
    await expect(log.getByText('En viaje')).toBeVisible()
    await log.close()
  },
)
