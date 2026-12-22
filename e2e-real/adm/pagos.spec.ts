import { COMPANIA, darDeAltaCaso } from '../support/casos'
import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

test.beforeEach(async ({ page }) => {
  await entrar(page, ROLES.adm)
})

/** El día en Argentina, como lo espera un campo de fecha. */
const hoy = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format()

test(
  'una factura cubre dos vehículos y una orden la paga: los dos quedan pagados',
  { tag: ['@H-ADM-08'] },
  async ({ page }) => {
    await darDeAltaCaso(page, 'ZZ261ZZ')
    await darDeAltaCaso(page, 'ZZ262ZZ')
    await page.getByRole('link', { name: 'Pagos y gastos' }).click()
    await page.getByRole('button', { name: 'Cargar la factura del proveedor' }).click()
    const ventana = page.getByRole('dialog')
    await expect(ventana.getByLabel('Compañía').locator('option:checked')).toHaveText(COMPANIA)
    await ventana.getByLabel('Tipo de comprobante').selectOption('Factura A')
    await ventana.getByLabel('Número', { exact: true }).fill('0009-00000261')
    await ventana.getByLabel('Fecha').fill(hoy())
    await ventana.getByLabel('Importe total').fill('1.000.000')
    await ventana.getByLabel(/^Sumar un vehículo/).fill('ZZ261ZZ')
    await ventana.getByRole('button', { name: /^Sumar RP \d+ · ZZ261ZZ$/ }).click()
    await ventana.getByRole('button', { name: 'Guardar la factura' }).click()
    await expect(ventana).toHaveCount(0)
    await expect(page.getByRole('table', { name: 'Facturas del proveedor' })).toContainText(
      '0009-00000261',
    )

    await enElMenu(page, 'Pagos').click()
    await page.getByRole('checkbox', { name: 'Pagar Factura A 0009-00000261' }).check()
    await page.getByRole('button', { name: /^Armar la orden de pago/ }).click()
    await ventana.getByLabel('Fecha del pago').fill(hoy())
    await ventana.getByLabel('Medio de pago').fill('Transferencia')
    await ventana.getByRole('button', { name: 'Confirmar el pago' }).click()
    await expect(page.getByText(/^Orden de pago \d+ confirmada\.$/)).toBeVisible()
    await page.getByRole('link', { name: 'Órdenes de pago' }).click()
    await expect(page.getByRole('table', { name: 'Órdenes de pago' })).toContainText(
      '0009-00000261',
    )

    await enElMenu(page, 'Casos').click()
    for (const dominio of ['ZZ261ZZ', 'ZZ262ZZ']) {
      await page.getByRole('searchbox').fill(dominio)
      await page.getByRole('button', { name: 'Buscar' }).click()
      await expect(page.getByRole('row', { name: new RegExp(dominio) })).toContainText('Pagado')
    }
  },
)

test('el costo en dólares con la cotización a mano queda en pesos y se suman los gastos', async ({
  page,
}) => {
  await darDeAltaCaso(page, 'ZZ263ZZ')
  await page.getByRole('link', { name: 'Pagos y gastos' }).click()
  await page.getByRole('button', { name: 'Cargar el costo' }).click()
  const ventana = page.getByRole('dialog')
  await ventana.getByLabel('Se pagó en').selectOption('Dólares')
  await ventana.getByLabel('Costo en dólares').fill('1.000')
  await ventana.getByLabel('Fecha del pago').fill(hoy())
  await ventana.getByLabel('Cargar la cotización a mano').check()
  await ventana.getByLabel('Dólar, compra').fill('1400')
  await ventana.getByLabel('Dólar, venta').fill('1500')
  await ventana.getByRole('button', { name: 'Guardar' }).click()
  await expect(ventana).toHaveCount(0)
  await expect(page.getByText(/1\.450\.000/).first()).toBeVisible()

  await page.getByRole('button', { name: 'Registrar un gasto' }).click()
  await ventana.getByLabel('Qué gasto es').selectOption('Reparación')
  await ventana.getByLabel('Concepto').fill('Cerradura')
  await ventana.getByLabel('Importe').fill('50.000')
  await ventana.getByLabel('Fecha').fill(hoy())
  await ventana.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText(/1\.500\.000/)).toBeVisible()
})

test('exporta la bandeja a Excel con los filtros puestos', async ({ page }) => {
  await enElMenu(page, 'Casos').click()
  const bajada = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar a Excel' }).click()
  expect((await bajada).suggestedFilename()).toMatch(/^vehiculos-.*\.xlsx$/)
})
