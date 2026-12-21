import { expect, test } from '@playwright/test'
import { perfilAdministrador, perfilVendedor } from './support/fixtures'
import { simularApi } from './support/mockApi'
import { manejadoresDePersonas } from './support/personasSimuladas'

/** Por área: el servidor lo dice en el perfil, sin que tenga el casillero. */
function administraPersonas() {
  return { ...perfilAdministrador(), administra_personas: true }
}

test('da de alta a una persona con sus roles y su sucursal', async ({ page }) => {
  const mandados: { clave: string; body: unknown }[] = []
  const sesion = administraPersonas()
  await simularApi(page, { sesion, alEntrar: sesion, extra: manejadoresDePersonas(mandados) })
  await page.goto('/')
  await page.getByRole('link', { name: 'Usuarios' }).click()
  await page.getByRole('button', { name: 'Dar de alta una persona' }).click()

  const ventana = page.getByRole('dialog')
  await ventana.getByLabel('Nombre').fill('Nueva Persona')
  await ventana.getByLabel('Usuario').fill('nueva.persona')
  await ventana.getByLabel('Correo').fill('nueva@e2e.test')
  await ventana.getByRole('checkbox', { name: 'Ruta' }).check()
  await ventana.getByRole('checkbox', { name: 'Vendedor' }).check()
  await ventana.getByRole('checkbox', { name: 'Buscador' }).check()
  await ventana.getByRole('button', { name: 'Dar de alta' }).click()

  await expect(page.getByText(/Se dio de alta a Nueva Persona/)).toBeVisible()
  expect(mandados).toEqual([
    {
      clave: 'POST',
      body: {
        nombre: 'Nueva Persona',
        usuario: 'nueva.persona',
        email: 'nueva@e2e.test',
        area: 'area-ventas',
        sucursales: ['suc-ruta'],
        roles: ['rol-vendedor', 'rol-buscador'],
      },
    },
  ])
})

test('cambia un rol con un toque y saca y devuelve el acceso', async ({ page }) => {
  const mandados: { clave: string; body: unknown }[] = []
  const sesion = administraPersonas()
  await simularApi(page, { sesion, alEntrar: sesion, extra: manejadoresDePersonas(mandados) })
  await page.goto('/usuarios')
  await page.getByRole('link', { name: 'Persona Prueba' }).click()

  await page.getByRole('checkbox', { name: 'Buscador' }).click()
  await expect(page.getByText('Se guardaron los roles.')).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Buscador' })).toBeChecked()

  await page.getByRole('button', { name: 'Sacar el acceso' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Sacar el acceso' }).click()
  await expect(page.getByText('Sin acceso', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Devolver el acceso' }).click()
  await expect(page.getByRole('button', { name: 'Sacar el acceso' })).toBeVisible()
  expect(mandados.map(({ clave }) => clave)).toEqual(['PUT roles', 'PATCH', 'PATCH'])
})

test('quien no administra personas no ve el acceso', async ({ page }) => {
  await simularApi(page, { sesion: perfilVendedor(), alEntrar: perfilVendedor() })
  await page.goto('/')

  await expect(page.getByRole('link', { name: 'Inicio' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Usuarios' })).toHaveCount(0)
})
