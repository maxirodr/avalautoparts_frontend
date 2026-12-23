import { expect, test } from '@playwright/test'
import { perfilAdministrador, perfilVendedor } from './support/fixtures'
import { manejadoresDeMatriz, matrizInicial } from './support/matrizSimulada'
import { responder, simularApi } from './support/mockApi'

test('el administrador destilda un permiso y guarda solo el rol que cambió', async ({ page }) => {
  const matriz = matrizInicial()
  const guardados: unknown[] = []
  await simularApi(page, {
    sesion: perfilAdministrador(),
    alEntrar: perfilAdministrador(),
    extra: manejadoresDeMatriz(matriz, guardados),
  })
  await page.goto('./')

  await page.getByRole('link', { name: 'Permisos' }).click()
  await expect(page.getByRole('heading', { name: 'Panel de permisos' })).toBeVisible()
  const guardar = page.getByRole('button', { name: 'Guardar los cambios' })
  await expect(guardar).toBeDisabled()

  const celda = page.getByRole('checkbox', { name: 'Armar la venta y tomar la seña — Vendedor' })
  await celda.uncheck()
  await expect(page.getByText('1 rol con cambios sin guardar')).toBeVisible()
  await guardar.click()

  await expect(page.getByText('Se guardaron los cambios. Rigen desde ahora.')).toBeVisible()
  expect(guardados).toEqual([{ roles: [{ uuid: 'rol-vendedor', permisos: ['casos.ver'] }] }])
  await expect(celda).not.toBeChecked()
  await expect(guardar).toBeDisabled()
})

test('un permiso protegido se ve con candado y no se puede tildar sin el derecho', async ({
  page,
}) => {
  await simularApi(page, {
    sesion: perfilAdministrador(),
    alEntrar: perfilAdministrador(),
    extra: manejadoresDeMatriz(matrizInicial(), []),
  })
  await page.goto('./permisos')

  await expect(page.getByText('permiso protegido')).toBeVisible()
  await expect(
    page.getByRole('checkbox', { name: 'Marcar «caso complicado» — Vendedor' }),
  ).toBeDisabled()
  await expect(page.getByText('casos.complicado')).toHaveCount(0)
})

test('quien no tiene el permiso no ve el acceso y la dirección muestra "sin permiso"', async ({
  page,
}) => {
  // El servidor decide quién entra al panel: a quien no tiene el casillero ni administra un área, 403.
  const sinPermiso = {
    message: 'No tenés permiso para hacer esto.',
    errors: { acceso: 'sin_permiso' },
  }
  await simularApi(page, {
    sesion: perfilVendedor(),
    alEntrar: perfilVendedor(),
    extra: { 'GET /identidad/matriz': (route) => responder(route, 403, sinPermiso) },
  })
  await page.goto('./')

  await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Permisos' })).toHaveCount(0)

  await page.goto('./permisos')
  await expect(page.getByRole('heading', { name: 'No tenés permiso para ver esto' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Panel de permisos' })).toHaveCount(0)
})
