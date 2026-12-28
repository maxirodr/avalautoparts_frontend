import { expect, test } from '@playwright/test'
import { manejadoresDeCasos } from './support/casosSimulados'
import { fichaSimulada } from './support/fichaSimulada'
import { perfilAdministracion } from './support/fixtures'
import { simularApi } from './support/mockApi'
import { manejadoresDePagos } from './support/pagosSimulados'

test('carga la factura del proveedor desde el caso y la paga con una orden', async ({ page }) => {
  const mandados: string[] = []
  const ficha = fichaSimulada()
  const sesion = perfilAdministracion()
  const extra = { ...manejadoresDeCasos(ficha, []), ...manejadoresDePagos(ficha, mandados) }
  await simularApi(page, { sesion, alEntrar: sesion, extra })

  await page.goto('/casos/caso-1')
  await page.getByRole('link', { name: 'Pagos y gastos' }).click()
  await expect(page.getByText('Falta la factura del proveedor.')).toBeVisible()
  await page.getByRole('button', { name: 'Cargar la factura del proveedor' }).click()
  const ventana = page.getByRole('dialog')
  await expect(ventana.getByLabel('Compañía')).toHaveValue('com-1')
  await ventana.getByLabel('Tipo de comprobante').selectOption('Factura A')
  await ventana.getByLabel('Número', { exact: true }).fill('0001-00000001')
  await ventana.getByLabel('Fecha').fill('2026-12-10')
  await ventana.getByLabel('Importe total').fill('1.000.000')
  await ventana.getByRole('button', { name: 'Guardar la factura' }).click()
  await expect(page.getByText('La factura quedó cargada.')).toBeVisible()
  await expect(page.getByText('Falta la factura del proveedor.')).toHaveCount(0)

  await page.goto('/pagos')
  await page.getByRole('checkbox', { name: 'Pagar Factura A 0001-00000001' }).check()
  await page.getByRole('button', { name: /^Armar la orden de pago/ }).click()
  await ventana.getByLabel('Fecha del pago').fill('2026-12-18')
  await ventana.getByLabel('Medio de pago').fill('Transferencia')
  await ventana.getByRole('button', { name: 'Confirmar el pago' }).click()
  await expect(page.getByText('Orden de pago 5 confirmada.')).toBeVisible()
  await expect(page.getByText('No hay facturas sin pagar')).toBeVisible()
  await page.getByRole('link', { name: 'Órdenes de pago' }).click()
  await expect(page.getByRole('table', { name: 'Órdenes de pago' })).toContainText('Transferencia')
  expect(mandados).toEqual(['factura', 'orden'])
})
