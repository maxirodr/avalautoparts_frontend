import { expect, test } from '@playwright/test'
import { fichaSimulada } from './support/fichaSimulada'
import { perfilAdministracion, perfilDeposito, perfilVendedor } from './support/fixtures'
import { simularApi } from './support/mockApi'
import { manejadoresDeTraslados } from './support/trasladosSimulados'

test('Administración emite el traslado de un vehículo y registra que salió', async ({ page }) => {
  const mandados: { clave: string; body: unknown }[] = []
  const sesion = perfilAdministracion()
  const extra = manejadoresDeTraslados(fichaSimulada(), mandados)
  await simularApi(page, { sesion, alEntrar: sesion, extra })
  await page.goto('/logistica')
  await expect(page.getByRole('rowheader', { name: '4012' })).toBeVisible()

  await page.getByRole('button', { name: /^Trasladar/ }).click()
  const ventana = page.getByRole('dialog')
  await ventana.getByLabel('Desde').selectOption('La Loma')
  await ventana.getByLabel('Hasta').selectOption('Parque Industrial')
  await ventana.getByRole('button', { name: 'Emitir la orden' }).click()
  await expect(page.getByText('Orden de traslado 7 emitida.')).toBeVisible()

  await page.getByRole('link', { name: 'Traslados en curso' }).click()
  await expect(page.getByText('La Loma → Parque Industrial')).toBeVisible()
  await page.getByRole('button', { name: 'Registrar la salida' }).click()
  await ventana.getByRole('button', { name: 'Registrar la salida' }).click()
  await expect(page.getByText('Salida registrada.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Registrar la llegada' })).toBeVisible()
  expect(mandados.map(({ clave }) => clave)).toEqual([
    'POST /casos/caso-1/traslados',
    'POST /casos/tramos/tramo-1/salida',
  ])
})

test('Depósito registra la salida, pero no emite traslados ni arma bateas', async ({ page }) => {
  const mandados: { clave: string; body: unknown }[] = []
  const sesion = perfilDeposito()
  const extra = manejadoresDeTraslados(fichaSimulada(), mandados)
  await simularApi(page, { sesion, alEntrar: sesion, extra })
  await page.goto('/logistica')
  await expect(page.getByRole('rowheader', { name: '4012' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Casos', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Trasladar/ })).toHaveCount(0)
  await expect(page.getByRole('checkbox')).toHaveCount(0)
})

test('quien no organiza movimientos ni ve los casos no entra a logística', async ({ page }) => {
  const sesion = perfilVendedor()
  await simularApi(page, { sesion, alEntrar: sesion })
  await page.goto('/logistica')
  await expect(page.getByRole('heading', { name: 'No tenés permiso para ver esto' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Logística' })).toHaveCount(0)
})
