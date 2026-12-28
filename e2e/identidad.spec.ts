import { expect, test } from '@playwright/test'
import { CLAVE_CORRECTA, perfilVendedor } from './support/fixtures'
import { simularApi } from './support/mockApi'

test('sin sesión manda a entrar; con la clave correcta entra y vuelve al inicio', async ({
  page,
}) => {
  await simularApi(page, { sesion: null, alEntrar: perfilVendedor() })
  await page.goto('./')

  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
  await expect(page).toHaveURL(/\/entrar$/)
  await page.getByLabel('Usuario').fill('vendedora.prueba')
  await page.getByLabel('Contraseña').fill(CLAVE_CORRECTA)
  await page.getByLabel('Sucursal').selectOption({ label: 'Centro' })
  await page.getByRole('button', { name: 'Entrar' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Mi día' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Vendedora Prueba · Centro' })).toBeVisible()
})

test('con la contraseña equivocada muestra el mensaje del servidor', async ({ page }) => {
  await simularApi(page, { sesion: null, alEntrar: perfilVendedor() })
  await page.goto('./entrar')

  await page.getByLabel('Usuario').fill('vendedora.prueba')
  await page.getByLabel('Contraseña').fill('otra-clave-cualquiera')
  await page.getByLabel('Sucursal').selectOption({ label: 'Ruta' })
  await page.getByRole('button', { name: 'Entrar' }).click()

  await expect(page.getByText('El usuario o la contraseña no son correctos.')).toBeVisible()
  await expect(page).toHaveURL(/\/entrar$/)
})

test('los campos y el botón de entrar se pueden tocar con guantes', async ({ page }) => {
  await simularApi(page, { sesion: null, alEntrar: perfilVendedor() })
  await page.goto('./entrar')

  for (const control of [
    page.getByLabel('Usuario'),
    page.getByLabel('Contraseña'),
    page.getByLabel('Sucursal'),
    page.getByRole('button', { name: 'Entrar' }),
  ]) {
    const caja = await control.boundingBox()
    expect(caja?.height ?? 0).toBeGreaterThanOrEqual(48)
  }
})

test('cambia de sucursal desde el menú sin volver a entrar', async ({ page }) => {
  await simularApi(page, { sesion: perfilVendedor(), alEntrar: perfilVendedor() })
  await page.goto('./')

  await page.getByRole('button', { name: 'Vendedora Prueba · Centro' }).click()
  await page.getByRole('button', { name: 'Cambiar de sucursal' }).click()
  await page.getByLabel('Sucursal donde estoy trabajando').selectOption({ label: 'Ruta' })
  await page.getByRole('button', { name: 'Cambiar', exact: true }).click()

  await expect(page.getByRole('button', { name: 'Vendedora Prueba · Ruta' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Entrar' })).toHaveCount(0)
})

test('mi cuenta muestra mis roles y cerrar sesión vuelve a entrar', async ({ page }) => {
  await simularApi(page, { sesion: perfilVendedor(), alEntrar: perfilVendedor() })
  await page.goto('./')

  await page.getByRole('button', { name: 'Vendedora Prueba · Centro' }).click()
  await page.getByRole('link', { name: 'Mi cuenta', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Mi cuenta' })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Mis roles' })).toContainText('Buscador')

  await page.getByRole('button', { name: 'Vendedora Prueba · Centro' }).click()
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
})

test('la sucursal recordada: en el celular se ve arriba y se cambia; en la computadora sigue el campo', async ({
  page,
  isMobile,
}) => {
  await simularApi(page, { sesion: null, alEntrar: perfilVendedor() })
  await page.addInitScript(() => {
    localStorage.setItem('aval:ultima-sucursal', 'suc-ruta')
  })
  await page.goto('./entrar')
  const campo = page.getByLabel('Sucursal')
  const cambiar = page.getByRole('button', { name: 'Cambiar la sucursal' })

  if (isMobile) {
    await expect(campo).toHaveCount(0)
    await cambiar.click()
  }
  await expect(cambiar).toHaveCount(0)
  await expect(campo).toHaveValue('suc-ruta')
})

test('en el celular entra con la sucursal recordada sin elegirla de nuevo', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'En la computadora el campo está siempre a la vista.')
  await simularApi(page, { sesion: null, alEntrar: perfilVendedor() })
  await page.addInitScript(() => {
    localStorage.setItem('aval:ultima-sucursal', 'suc-ruta')
  })
  await page.goto('./entrar')
  await page.getByLabel('Usuario').fill('vendedora.prueba')
  await page.getByLabel('Contraseña').fill(CLAVE_CORRECTA)
  await page.getByRole('button', { name: 'Entrar' }).click()

  await expect(page.getByRole('button', { name: 'Vendedora Prueba · Ruta' })).toBeVisible()
})
