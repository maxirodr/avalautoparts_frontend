import { ordenesSalvo, probarAccesoDelRol, predioYStockSalvo } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'
import { cerrarSesion, enElMenu, entrar, expect, test } from '../support/test'

probarAccesoDelRol(ROLES.sis, {
  historias: { entra: 'H-SIS-01' },
  abre: 'Usuarios',
  accesos: ['Usuarios', 'Permisos', 'Registro de actividad'],
  menu: [
    'Inicio',
    'Usuarios',
    'Permisos',
    'Horarios',
    'Actividad',
    'Parámetros',
    'Palabras de los estados',
    'Textos de avisos',
    'Importación',
  ],
  sinPermiso: [...predioYStockSalvo(), ...ordenesSalvo()],
})

test('abre el panel con la matriz real y cambia de sucursal sin volver a entrar', async ({
  page,
}) => {
  await entrar(page, ROLES.sis)
  await enElMenu(page, 'Permisos').click()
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
