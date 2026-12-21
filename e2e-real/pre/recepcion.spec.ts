import type { Page } from '@playwright/test'
import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

const FOTO = 'public/icono-512.png'

async function abrirRecepcion(page: Page) {
  await entrar(page, ROLES.pre)
  await enElMenu(page, 'Recepción').click()
  await expect(page.getByRole('heading', { level: 1, name: 'Recepción' })).toBeVisible()
}

async function buscar(page: Page, texto: string) {
  await page.getByLabel('Patente del vehículo que llega').fill(texto)
  await page.getByRole('button', { name: 'Buscar', exact: true }).click()
}

test('recibe un vehículo con lo que falta, la foto y el comentario, y después le suma otra foto', async ({
  page,
}) => {
  await abrirRecepcion(page)
  await buscar(page, 'zz 901 zz')
  await expect(page.getByRole('heading', { name: /apto para desarmar$/i })).toBeVisible()
  await expect(page.getByText('900001', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /^D-1 Completo/ })).toBeDisabled()
  await page.getByRole('button', { name: /^D-2/ }).click()

  await page.getByRole('button', { name: 'Marcar una pieza' }).click()
  await page.getByRole('button', { name: 'Falta', exact: true }).first().click()
  await page.getByRole('button', { name: 'Está bien' }).nth(1).click()
  await page.getByRole('button', { name: 'Listo' }).click()
  await expect(page.getByText(/^Las otras 2 quedan cargadas/)).toBeVisible()
  await page.getByRole('button', { name: /^Seguir/ }).click()
  await page.getByLabel('Sacar foto').setInputFiles(FOTO)
  await expect(page.getByRole('img', { name: 'Foto 1' })).toBeVisible()
  await page.getByLabel('Comentario del receptor').fill('Prueba: bajó de la batea')
  await page.getByRole('button', { name: 'Dar por recibido' }).click()
  await expect(page.getByText(/^Recibido\. El mostrador ya ve sus piezas/)).toBeVisible()
  await expect(page.getByRole('link', { name: /sin enviar/ })).toHaveCount(0)

  await page.getByRole('button', { name: 'Recibir otro vehículo' }).click()
  await buscar(page, '900001')
  await expect(page.getByText(/ya está recibido\. Está en .*D-2/)).toBeVisible()
  await page.getByLabel('Sacar foto').setInputFiles('public/icono-192.png')
  await expect(page.getByText('1 sacada · sin tope')).toBeVisible()
  await expect(page.getByRole('link', { name: /sin enviar/ })).toHaveCount(0)
})

test('un 08 se recibe sin cargar piezas', async ({ page }) => {
  await abrirRecepcion(page)
  await buscar(page, 'ZZ902ZZ')
  await expect(page.getByText('Se vende entero: se recibe sin cargar piezas.')).toBeVisible()
  await page.getByRole('button', { name: /^Descarga/ }).click()
  await page.getByRole('button', { name: /^Seguir/ }).click()
  await page.getByRole('button', { name: 'Dar por recibido' }).click()
  await expect(page.getByText('Recibido.', { exact: true })).toBeVisible()
})

test('el que no está cargado se registra igual, por identificar', async ({ page }) => {
  await abrirRecepcion(page)
  await buscar(page, 'ZZ999AA')
  await expect(page.getByText('No aparece ningún vehículo con «ZZ999AA».')).toBeVisible()
  await page.getByRole('button', { name: 'Registrar por identificar' }).click()
  await page.getByRole('button', { name: /^D-2/ }).click()
  await page.getByRole('button', { name: /^Seguir/ }).click()
  await page.getByRole('button', { name: 'Dar por recibido' }).click()
  await expect(page.getByText(/^Registrado\. Le avisamos a administración/)).toBeVisible()
})

test('sin señal lo recibe igual y se envía solo, una sola vez, cuando vuelve', async ({
  page,
  context,
}) => {
  await abrirRecepcion(page)
  await buscar(page, 'ZZ903ZZ')
  await expect(page.getByRole('button', { name: /^D-2/ })).toBeVisible()
  await page.getByRole('button', { name: 'Dejar este vehículo y buscar otro' }).click()
  await page.waitForLoadState('networkidle')

  await context.setOffline(true)
  await buscar(page, 'ZZ903ZZ')
  await page.getByRole('button', { name: /^D-2/ }).click()
  await page.getByRole('button', { name: /^Seguir/ }).click()
  await page.getByRole('button', { name: 'Dar por recibido' }).click()
  await expect(page.getByText(/^No enviado todavía/)).toBeVisible()
  await expect(page.getByRole('link', { name: '1 sin enviar' })).toBeVisible()

  await context.setOffline(false)
  await expect(page.getByText(/^Recibido\./)).toBeVisible()
  await expect(page.getByRole('link', { name: /sin enviar/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Recibir otro vehículo' }).click()
  await buscar(page, 'ZZ903ZZ')
  await expect(page.getByText(/ya está recibido/)).toBeVisible()
})
