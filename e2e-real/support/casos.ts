import type { Page } from '@playwright/test'
import { enElMenu, expect } from './test'

/** Lo que `scripts/e2e-real/datos.php` deja sembrado: todo inventado. */
export const COMPANIA = 'Aseguradora Ficticia'
export const TRAMITADOR = 'Tramitador Ficticio · tramitador@e2e.test'

/** Espera el alta: el buscador de la bandeja también dice «dominio» y se llevaría lo escrito. */
export async function abrirElAlta(page: Page): Promise<void> {
  await enElMenu(page, 'Casos').click()
  await page.getByRole('link', { name: 'Nuevo caso' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Nuevo caso' })).toBeVisible()
}

/** Da de alta un caso por la pantalla. Deja abierta su ficha y devuelve el RP que tomó. */
export async function darDeAltaCaso(page: Page, dominio: string, tipo = '04D'): Promise<string> {
  await abrirElAlta(page)
  await page.getByLabel('Dominio').fill(dominio)
  await page.getByLabel('Marca', { exact: true }).selectOption('Marca Ficticia')
  await page.getByLabel('Modelo', { exact: true }).selectOption('Modelo Uno')
  await page.getByLabel('Año').fill('2019')
  await page.getByLabel('Tipo de caso').selectOption(tipo)
  // El 08 pide su variante: recupero de robo o pago por diferencia.
  if (tipo === '08') await page.getByLabel('Variante').selectOption({ index: 1 })
  await page.getByLabel('Compañía').selectOption(COMPANIA)
  await page.getByLabel('Tramitador').selectOption(TRAMITADOR)
  await page.getByLabel('Número de siniestro').fill(`SIN-${dominio}`)
  await page.getByRole('button', { name: 'Dar de alta el caso' }).click()
  return rpDeLaFicha(page)
}

/** Espera la confirmación y lee el RP de la cabecera. */
export async function rpDeLaFicha(page: Page): Promise<string> {
  const confirmacion = page.getByText(/^El caso quedó con el RP \d+\.$/)
  await expect(confirmacion).toBeVisible()
  const rp = /\d+/.exec(await confirmacion.innerText())?.[0] ?? ''
  await expect(page.getByRole('heading', { level: 1, name: `RP ${rp}` })).toBeVisible()
  return rp
}

export async function abrirCaso(page: Page, dominio: string): Promise<void> {
  await enElMenu(page, 'Casos').click()
  await page.getByRole('searchbox').fill(dominio)
  await page.getByRole('button', { name: 'Buscar' }).click()
  await page
    .getByRole('row', { name: new RegExp(dominio) })
    .getByRole('link')
    .click()
  await expect(page.getByRole('heading', { level: 1, name: /^RP/ })).toBeVisible()
}
