import { expect, test } from '@playwright/test'
import { CLAVE_CORRECTA, perfilVendedor } from './support/fixtures'
import { responder, simularApi } from './support/mockApi'

test.beforeEach(async ({ page }) => {
  await simularApi(page, { sesion: perfilVendedor(), alEntrar: perfilVendedor() })
})

test('abre la app con sesión y muestra la pantalla de inicio', async ({ page }) => {
  await page.goto('./')

  await expect(page).toHaveTitle('Aval Autopartes')
  await expect(page.getByRole('heading', { level: 1, name: 'Mi día' })).toBeVisible()
})

test('una dirección inexistente muestra el estado vacío con salida al inicio', async ({ page }) => {
  await page.goto('./no-existe')

  await expect(page.getByRole('heading', { name: 'No encontramos esta pantalla' })).toBeVisible()
  await page.getByRole('link', { name: 'Volver al inicio' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Mi día' })).toBeVisible()
})

test('abre en la pantalla de su trabajo y el inicio no ofrece lo que no tiene pantalla', async ({
  page,
}) => {
  const actividad = { clave: 'actividad', nombre: 'Registro de actividad' }
  const alEntrar = { ...perfilVendedor(), permisos: ['identidad.ver_actividad'] }
  await simularApi(page, {
    sesion: null,
    alEntrar,
    extra: {
      'GET /identidad/inicio': (route) =>
        responder(route, 200, {
          data: {
            abre: actividad,
            accesos: [{ clave: 'sin_pantalla', nombre: 'Lo que todavía no existe' }, actividad],
            numeros: [],
          },
        }),
    },
  })
  await page.goto('./entrar')
  await page.getByLabel('Usuario').fill('vendedora.prueba')
  await page.getByLabel('Contraseña').fill(CLAVE_CORRECTA)
  await page.getByLabel('Sucursal').selectOption({ label: 'Centro' })
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/actividad$/)

  await page.getByRole('link', { name: 'Inicio' }).click()
  await expect(page.getByRole('link', { name: 'Registro de actividad' })).toBeVisible()
  await expect(page.getByText('Lo que todavía no existe')).toHaveCount(0)
})
