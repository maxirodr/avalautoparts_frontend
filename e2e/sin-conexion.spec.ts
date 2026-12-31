import { expect, test } from '@playwright/test'
import { simularApi } from './support/mockApi'
import { perfilReceptor, simularPredio } from './support/predioSimulado'

// Con el service worker de verdad: es el que abre la app cuando no hay señal.
test.use({ serviceWorkers: 'allow' })

test('sin señal la app abre, busca, recibe, y al volver la señal se envía sola una vez', async ({
  page,
  context,
}) => {
  const sesion = perfilReceptor()
  const predio = simularPredio(() => sesion)
  await simularApi(page, { sesion, alEntrar: sesion, extra: predio.extra })
  await page.goto('./recepcion')
  await expect(page.getByLabel('Patente del vehículo que llega')).toBeVisible()
  await page.evaluate('navigator.serviceWorker.ready.then(() => undefined)')
  // Los lugares libres se guardan cuando se los ve por primera vez.
  await page.getByLabel('Patente del vehículo que llega').fill('ZZ999ZZ')
  await page.getByRole('button', { name: 'Buscar' }).click()
  await expect(page.getByRole('button', { name: /D-2/ })).toBeVisible()
  await page.getByRole('button', { name: 'Dejar este vehículo y buscar otro' }).click()
  // Dejarlo borra lo cargado en el equipo antes de volver a la búsqueda: recién ahí se corta la señal.
  await expect(page.getByLabel('Patente del vehículo que llega')).toBeVisible()

  predio.haySenal = false
  await context.setOffline(true)
  await page.reload()
  await page.getByLabel('Patente del vehículo que llega').fill('zz 999 zz')
  await page.getByRole('button', { name: 'Buscar' }).click()
  await expect(page.getByText('99001')).toBeVisible()
  await expect(page.getByText(/Sin señal\. Lugares libres con los datos de/)).toBeVisible()
  await page.getByRole('button', { name: /D-2/ }).click()
  await page.getByRole('button', { name: /Seguir/ }).click()
  await page.getByRole('button', { name: 'Dar por recibido' }).click()
  await expect(page.getByText(/^No enviado todavía/)).toBeVisible()
  await expect(page.getByRole('link', { name: '1 sin enviar' })).toBeVisible()

  predio.haySenal = true
  await context.setOffline(false)
  await expect(page.getByText(/^Recibido\./)).toBeVisible()
  await expect(page.getByRole('link', { name: /sin enviar/ })).toHaveCount(0)
  expect(predio.llegaron).toHaveLength(1)
})
