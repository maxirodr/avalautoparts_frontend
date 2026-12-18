import { cerrarSesion, entrar, expect, test } from './support/test'

test('el vendedor entra en su sucursal, no ve Permisos y al cerrar sesión vuelve a entrar', async ({
  page,
}) => {
  await entrar(page, { usuario: 'vendedor', sucursal: 'Centro' })

  await expect(page.getByRole('heading', { level: 1, name: 'Aval Autopartes' })).toBeVisible()
  const menu = page.getByRole('button', { name: 'Vendedor de Prueba · Centro' })
  await expect(menu).toBeVisible()
  const principal = page.getByRole('navigation', { name: 'Principal' })
  await expect(principal.getByRole('link', { name: 'Inicio' })).toBeVisible()
  await expect(principal.getByRole('link', { name: 'Permisos' })).toHaveCount(0)

  await page.goto('./permisos')
  await expect(page.getByRole('heading', { name: 'No tenés permiso para ver esto' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Panel de permisos' })).toHaveCount(0)

  await cerrarSesion(page, 'Vendedor de Prueba · Centro')
  // La sesión se cerró en el servidor: recargar no la recupera.
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
})

test('el administrador del sistema ve Permisos, abre el panel con la matriz real y cambia de sucursal', async ({
  page,
}) => {
  await entrar(page, { usuario: 'sistema', sucursal: 'Centro' })
  await expect(page.getByRole('button', { name: 'Sistema de Prueba · Centro' })).toBeVisible()

  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Permisos' })
    .click()
  await expect(page.getByRole('heading', { name: 'Panel de permisos' })).toBeVisible()
  await expect(page.getByRole('checkbox').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Guardar los cambios' })).toBeDisabled()

  await page.getByRole('button', { name: 'Sistema de Prueba · Centro' }).click()
  await page.getByRole('button', { name: 'Cambiar de sucursal' }).click()
  await page.getByLabel('Sucursal donde estoy trabajando').selectOption({ label: 'Ruta' })
  await page.getByRole('button', { name: 'Cambiar', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Sistema de Prueba · Ruta' })).toBeVisible()

  // El cambio quedó en la sesión del servidor, no solo en pantalla.
  await page.reload()
  await expect(page.getByRole('button', { name: 'Sistema de Prueba · Ruta' })).toBeVisible()

  await cerrarSesion(page, 'Sistema de Prueba · Ruta')
})

test('con la contraseña equivocada muestra el mensaje del servidor y no entra', async ({
  page,
}) => {
  await entrar(page, {
    usuario: 'vendedor',
    sucursal: 'Centro',
    contrasena: 'no-es-la-clave-de-e2e',
  })

  await expect(page.getByText('El usuario o la contraseña no son correctos.')).toBeVisible()
  await expect(page).toHaveURL(/\/entrar$/)
  await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(0)
})

test('quien no tiene la sucursal no entra en ella y sí en la suya', async ({ page }) => {
  await entrar(page, { usuario: 'otra-sucursal', sucursal: 'Centro' })

  await expect(
    page.getByText('No tenés acceso a esa sucursal. Elegí una de las tuyas.'),
  ).toBeVisible()
  await expect(page).toHaveURL(/\/entrar$/)

  await page.getByLabel('Sucursal').selectOption({ label: 'Ruta' })
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('button', { name: 'Otra Sucursal de Prueba · Ruta' })).toBeVisible()
})
