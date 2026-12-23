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

test(
  'recibe un vehículo con lo que falta, la foto y el comentario, y después le suma otra foto',
  { tag: ['@H-PRE-02', '@H-PRE-03', '@H-PRE-05', '@H-PRE-06', '@H-PRE-07'] },
  async ({ page }) => {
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
  },
)

test('entra desde el celular y abre en la recepción', { tag: '@H-PRE-01' }, async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 })
  await entrar(page, ROLES.pre)
  await expect(page.getByRole('heading', { level: 1, name: 'Recepción' })).toBeVisible()
  await expect(page.getByLabel('Patente del vehículo que llega')).toBeVisible()
})

test('un 08 se recibe sin cargar piezas', { tag: '@H-PRE-09' }, async ({ page }) => {
  await abrirRecepcion(page)
  await buscar(page, 'ZZ902ZZ')
  await expect(page.getByText('Se vende entero: se recibe sin cargar piezas.')).toBeVisible()
  await page.getByRole('button', { name: /^Descarga/ }).click()
  await page.getByRole('button', { name: /^Seguir/ }).click()
  await page.getByRole('button', { name: 'Dar por recibido' }).click()
  await expect(page.getByText('Recibido.', { exact: true })).toBeVisible()
})

test(
  'pasa el vehículo de la ubicación provisoria a su sector',
  { tag: '@H-PRE-04' },
  async ({ page }) => {
    await entrar(page, ROLES.pre)
    await enElMenu(page, 'Cambiar de lugar').click()
    await page.getByLabel('RP o patente del vehículo').fill('900002')
    await page.getByRole('button', { name: 'Buscar' }).click()
    await expect(page.getByText(/^Ahora está en .*Descarga/)).toBeVisible()
    await page.getByRole('button', { name: /^D-2/ }).click()
    await page.getByRole('button', { name: /^Pasarlo a/ }).click()
    await expect(page.getByText(/^Listo\. Ahora está en .*D-2/)).toBeVisible()
  },
)

test(
  'confirma en una tanda las piezas del vehículo que recibió',
  { tag: '@H-PRE-19' },
  async ({ page }) => {
    // Lo recibe él, sin marcar piezas: todas quedan sugeridas para confirmar después.
    await abrirRecepcion(page)
    await buscar(page, 'ZZ904ZZ')
    await page.getByRole('button', { name: /^Descarga/ }).click()
    await page.getByRole('button', { name: /^Seguir/ }).click()
    await page.getByRole('button', { name: 'Dar por recibido' }).click()
    await expect(page.getByText(/^Recibido\./)).toBeVisible()

    await enElMenu(page, 'Piezas sugeridas').click()
    await page.getByRole('link', { name: /RP 900004/ }).click()
    const piezas = page.getByRole('list', { name: 'Piezas a confirmar' }).locator('> li')
    await expect(piezas).not.toHaveCount(0)
    const cuantas = await piezas.count()
    for (let i = 0; i < cuantas; i++) {
      await piezas.nth(i).getByRole('button', { name: 'Está', exact: true }).click()
    }
    await page
      .getByRole('button', { name: `Guardar ${String(cuantas)} piezas de ${String(cuantas)}` })
      .click()
    await expect(page.getByText('No quedan piezas por confirmar')).toBeVisible()
  },
)

test(
  'el que no está cargado se registra igual, por identificar',
  { tag: '@H-PRE-08' },
  async ({ page }) => {
    await abrirRecepcion(page)
    await buscar(page, 'ZZ999AA')
    await expect(page.getByText('No aparece ningún vehículo con «ZZ999AA».')).toBeVisible()
    await page.getByRole('button', { name: 'Registrar por identificar' }).click()
    await page.getByRole('button', { name: /^D-2/ }).click()
    await page.getByRole('button', { name: /^Seguir/ }).click()
    await page.getByRole('button', { name: 'Dar por recibido' }).click()
    await expect(page.getByText(/^Registrado\. Le avisamos a administración/)).toBeVisible()
  },
)

test(
  'sin señal lo recibe igual y se envía solo, una sola vez, cuando vuelve',
  { tag: '@H-PRE-10' },
  async ({ page, context }) => {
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
  },
)
