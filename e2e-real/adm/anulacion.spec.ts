import type { Browser, Page } from '@playwright/test'
import { darDeAltaCaso } from '../support/casos'
import { ROLES } from '../support/roles'
import { entrar, expect, test } from '../support/test'

/** Administración pide y Supervisión decide: dos personas, cada una en su equipo. */
async function pedirLaAnulacion(page: Page, dominio: string, motivo: string): Promise<string> {
  await entrar(page, ROLES.adm)
  const rp = await darDeAltaCaso(page, dominio)
  await page.getByRole('button', { name: 'Pedir la anulación' }).click()
  const ventana = page.getByRole('dialog')
  await ventana.getByLabel('Motivo').fill(motivo)
  await ventana.getByRole('button', { name: 'Pedir la anulación' }).click()
  await expect(page.getByRole('region', { name: 'Anulación' })).toContainText('espera autorización')
  // Quien la pide no puede responder su propio pedido.
  await page.getByRole('link', { name: 'Ver el pedido' }).click()
  await expect(page.getByText(motivo)).toBeVisible()
  await expect(page.getByRole('button', { name: /^Autorizar/ })).toHaveCount(0)
  await page.getByRole('link', { name: 'Ver el caso' }).click()
  await expect(page.getByRole('heading', { level: 1, name: `RP ${rp}` })).toBeVisible()
  return rp
}

/** Supervisión lo encuentra por su bandeja de autorizaciones y mira el caso antes de decidir. */
async function comoSupervision(browser: Browser, rp: string): Promise<Page> {
  const sup = await browser.newPage()
  await entrar(sup, ROLES.sup)
  await sup.getByRole('button', { name: 'Supervisión de Prueba · Centro' }).click()
  await sup.getByRole('link', { name: 'Autorizaciones' }).click()
  await sup
    .getByRole('row', { name: new RegExp(`RP ${rp}\\b`) })
    .getByRole('link')
    .first()
    .click()
  await sup.getByRole('link', { name: 'Ver el caso' }).click()
  await expect(sup.getByRole('heading', { level: 1, name: `RP ${rp}` })).toBeVisible()
  await sup.getByRole('link', { name: 'Ver el pedido' }).click()
  return sup
}

test(
  'pide la anulación, Supervisión la autoriza y el caso queda anulado con su RP',
  { tag: ['@H-ADM-22', '@H-SUP-12'] },
  async ({ page, browser }) => {
    const rp = await pedirLaAnulacion(page, 'ZZ211ZZ', 'Se cargó dos veces')

    const sup = await comoSupervision(browser, rp)
    await sup.getByRole('button', { name: /^Autorizar/ }).click()
    await sup.getByRole('dialog').getByRole('button', { name: 'Autorizar' }).click()
    await expect(sup.getByRole('button', { name: /^Autorizar/ })).toHaveCount(0)
    await sup.getByRole('link', { name: 'Ver el caso' }).click()
    await expect(sup.getByRole('region', { name: 'Anulación' })).toContainText('Anulado el')
    await sup.close()

    await page.reload()
    await expect(page.getByRole('region', { name: 'Anulación' })).toContainText(
      'Se cargó dos veces',
    )
    await expect(page.getByRole('button', { name: 'Pedir la anulación' })).toHaveCount(0)
    // El RP no se vuelve a usar aunque el caso esté anulado.
    expect(Number(await darDeAltaCaso(page, 'ZZ212ZZ'))).toBeGreaterThan(Number(rp))
  },
)

test(
  'Supervisión rechaza la anulación: el caso sigue y se puede volver a pedir',
  { tag: ['@H-SUP-12'] },
  async ({ page, browser }) => {
    const rp = await pedirLaAnulacion(page, 'ZZ213ZZ', 'La compañía se arrepintió')

    const sup = await comoSupervision(browser, rp)
    await sup.getByRole('button', { name: /^Rechazar/ }).click()
    const ventana = sup.getByRole('dialog')
    await ventana.getByRole('button', { name: 'Rechazar' }).click()
    await expect(ventana.getByText(/Contá por qué lo rechazás/)).toBeVisible()
    await ventana.getByLabel('Motivo').fill('El vehículo ya está en camino')
    await ventana.getByRole('button', { name: 'Rechazar' }).click()
    await expect(sup.getByText('El vehículo ya está en camino')).toBeVisible()
    await sup.close()

    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: `RP ${rp}` })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Anulación' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Pedir la anulación' })).toBeVisible()
  },
)
