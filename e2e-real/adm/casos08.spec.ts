import type { Page } from '@playwright/test'
import { abrirCaso, darDeAltaCaso } from '../support/casos'
import { ROLES } from '../support/roles'
import { entrar, expect, test } from '../support/test'

const PAPEL = {
  name: 'papel.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF'),
}
const hoy = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format()

test.beforeEach(async ({ page }) => {
  await entrar(page, ROLES.adm)
})

async function abrirEl08(page: Page, dominio: string) {
  await darDeAltaCaso(page, dominio, '08')
  await abrirCaso(page, dominio)
  await page.getByRole('link', { name: 'Ver su circuito del 08' }).click()
  await expect(page.getByRole('heading', { level: 1, name: /^08 · RP \d+$/ })).toBeVisible()
}

test(
  'un 08 con factura que se vende: cada fecha pide su comprobante',
  { tag: ['@H-ADM-27', '@H-ADM-28'] },
  async ({ page }) => {
    await abrirEl08(page, 'ZZ281ZZ')
    const ventana = page.getByRole('dialog')
    await page.getByRole('button', { name: 'Cargar los datos' }).click()
    await ventana.getByLabel('¿Lleva factura?').selectOption({ index: 1 })
    await ventana.getByLabel('Registro donde está radicado').fill('Registro Ficticio 1')
    await ventana.getByLabel('Provincia', { exact: true }).selectOption({ index: 1 })
    await ventana.getByLabel('Quién cobra la patente').selectOption('Provincia')
    await ventana.getByLabel('Deuda de patentes con la que se toma').fill('10.000')
    await ventana.getByRole('button', { name: 'Guardar' }).click()
    await expect(ventana).toHaveCount(0)
    await expect(page.getByText('Registro Ficticio 1').first()).toBeVisible()

    await page.getByRole('button', { name: 'Registrar la factura de compra' }).click()
    await ventana.getByLabel('Cuál es').selectOption('Factura de la compañía')
    await ventana.getByLabel('Número').fill('0001-00000281')
    await ventana.getByLabel('Fecha').fill(hoy())
    await ventana.getByRole('button', { name: 'Guardar' }).click()
    await expect(ventana.getByText('Adjuntá el comprobante.')).toBeVisible()
    await ventana.getByLabel('Comprobante (PDF o foto)').setInputFiles(PAPEL)
    await ventana.getByRole('button', { name: 'Guardar' }).click()
    await expect(ventana).toHaveCount(0)

    await page.getByRole('button', { name: 'Registrar la venta' }).click()
    await ventana.getByLabel('Nombre completo del cliente').fill('Cliente Ficticio')
    await ventana.getByLabel('Fecha de la venta').fill(hoy())
    await ventana.getByLabel('Comprobante (PDF o foto)').setInputFiles(PAPEL)
    await ventana.getByRole('button', { name: 'Guardar' }).click()
    await expect(ventana).toHaveCount(0)
    const recorrido = page.getByRole('table', { name: 'Compra, transferencias y venta' })
    await expect(recorrido).toContainText('0001-00000281')
    await expect(recorrido).toContainText('Cliente Ficticio')
  },
)

test(
  'una transferencia a nombre de Aval propone el trámite impositivo y la cuota se paga',
  { tag: ['@H-ADM-29', '@H-ADM-30', '@H-ADM-31'] },
  async ({ page }) => {
    await abrirEl08(page, 'ZZ282ZZ')
    const ventana = page.getByRole('dialog')
    await page.getByRole('button', { name: 'Cargar los datos' }).click()
    await ventana.getByLabel('¿Lleva factura?').selectOption({ index: 2 })
    await ventana.getByLabel('Registro donde está radicado').fill('Registro Ficticio 1')
    await ventana.getByLabel('Provincia', { exact: true }).selectOption({ index: 1 })
    await ventana.getByLabel('Quién cobra la patente').selectOption('Provincia')
    await ventana.getByRole('button', { name: 'Guardar' }).click()
    await expect(ventana).toHaveCount(0)

    await page.getByRole('button', { name: 'Registrar una transferencia' }).click()
    await ventana.getByLabel('A nombre de quién queda').selectOption('De Aval')
    await ventana.getByLabel('Registro', { exact: true }).fill('Registro Ficticio 2')
    await ventana.getByLabel('Provincia', { exact: true }).selectOption({ index: 2 })
    await ventana.getByLabel('Quién cobra la patente').selectOption('Provincia')
    await ventana.getByLabel('Fecha').fill(hoy())
    await ventana.getByLabel('Título (PDF o foto)').setInputFiles(PAPEL)
    await ventana.getByRole('button', { name: 'Guardar' }).click()
    await expect(ventana).toHaveCount(0)
    await expect(page.getByRole('table', { name: 'Trámites impositivos' })).toContainText(
      'Sin hacer',
    )

    await page.getByRole('button', { name: 'Registrar un paso' }).click()
    await ventana.getByLabel('Qué pasó').selectOption('Se presentó')
    await ventana.getByLabel('Número de trámite').fill('TR-282')
    await ventana.getByLabel('Fecha', { exact: true }).fill(hoy())
    await ventana.getByLabel('Correo del ente (PDF o foto)').setInputFiles(PAPEL)
    await ventana.getByRole('button', { name: 'Guardar' }).click()
    await expect(ventana).toHaveCount(0)
    await expect(page.getByText('Presentada, sin resolver').first()).toBeVisible()

    await page.getByRole('button', { name: 'Cargar una cuota' }).click()
    await ventana.getByLabel('Quién la cobra').selectOption('Provincia')
    await ventana.getByLabel('Cuota', { exact: true }).fill('12/2026')
    await ventana.getByLabel('Importe').fill('15.000')
    await ventana.getByLabel('Vence el').fill(hoy())
    await ventana.getByRole('button', { name: 'Guardar' }).click()
    await page.getByRole('button', { name: 'Pagar la cuota 12/2026' }).click()
    await ventana.getByLabel('Fecha del pago').fill(hoy())
    await ventana.getByLabel('Comprobante (PDF o foto)').setInputFiles(PAPEL)
    await ventana.getByRole('button', { name: 'Guardar' }).click()
    await expect(
      page.getByRole('link', { name: 'Abrir el comprobante de la cuota 12/2026' }),
    ).toBeVisible()
  },
)
