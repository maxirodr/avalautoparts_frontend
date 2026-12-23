import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

test(
  'quien administra un área crea roles en ella y les cambia los permisos de su área',
  { tag: ['@H-SIS-12'] },
  async ({ page, browser }) => {
    await entrar(page, ROLES.sis)
    await enElMenu(page, 'Usuarios').click()
    await page.getByRole('button', { name: 'Nombrar un administrador de área' }).click()
    const ventana = page.getByRole('dialog')
    await ventana.getByLabel('Área').selectOption({ label: 'Ventas' })
    await ventana.getByLabel('Buscar persona').fill('Vendedor de')
    const vendedor = ventana.getByRole('checkbox', { name: 'Vendedor de Prueba' })
    // Otro spec de la carpeta puede haberlo nombrado ya: sin cambios, no hay nada que guardar.
    if (await vendedor.isChecked()) {
      await ventana.getByRole('button', { name: 'Cancelar' }).click()
    } else {
      await vendedor.check()
      await ventana.getByRole('button', { name: 'Guardar los administradores' }).click()
    }
    await expect(ventana).toHaveCount(0)

    const otroNavegador = await browser.newContext()
    const deVentas = await otroNavegador.newPage()
    await entrar(deVentas, ROLES.ven)
    await enElMenu(deVentas, 'Permisos').click()
    await expect(deVentas.getByRole('region', { name: 'Grilla de permisos' })).toBeVisible()
    await expect(
      deVentas.getByText('Ves los roles y permisos de las áreas que administrás.'),
    ).toBeVisible()

    // Administra una sola área: el rol nuevo ya viene en ella.
    await deVentas.getByRole('button', { name: 'Crear un rol nuevo' }).click()
    const crear = deVentas.getByRole('dialog')
    await expect(crear.getByLabel('Área del rol').locator('option:checked')).toHaveText('Ventas')
    await crear.getByLabel('Nombre del rol').fill('Mostrador de Ventas')
    await crear.getByRole('button', { name: 'Crear el rol' }).click()
    await expect(crear).toHaveCount(0)

    // Lo renombra o lo desactiva; ni marcarlo fijo ni borrarlo.
    await deVentas.getByRole('button', { name: 'Opciones del rol Mostrador de Ventas' }).click()
    const opciones = deVentas.getByRole('dialog')
    await expect(opciones.getByLabel('Nombre del rol')).toBeEditable()
    await expect(opciones.getByRole('button', { name: 'Borrar el rol' })).toHaveCount(0)
    await expect(opciones.getByText('Fijo, para que nadie lo borre por error')).toHaveCount(0)
    await opciones.getByRole('button', { name: 'Cancelar' }).click()

    const casillero = deVentas
      .getByRole('checkbox', { name: / — Mostrador de Ventas$/ })
      .and(deVentas.locator(':enabled'))
      .first()
    await casillero.check()
    await deVentas.getByRole('button', { name: 'Guardar los cambios' }).click()
    await expect(deVentas.getByRole('status').filter({ hasText: 'sin guardar' })).toHaveCount(0)
    await deVentas.reload()
    await expect(
      deVentas.getByRole('checkbox', { name: / — Mostrador de Ventas$/, checked: true }),
    ).toHaveCount(1)
    await otroNavegador.close()
  },
)
