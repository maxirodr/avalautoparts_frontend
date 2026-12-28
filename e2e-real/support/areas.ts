import type { Page } from '@playwright/test'
import { enElMenu, expect } from './test'

/**
 * Nombra (o deja de nombrar) a Vendedor de Prueba administrador del área de Ventas, con la sesión
 * de Sistema. Quien lo nombra lo saca al terminar: si no, el vendedor sigue viendo Usuarios y
 * Permisos en las historias que corren después en la misma base.
 */
export async function vendedorAdministraVentas(page: Page, administra: boolean): Promise<void> {
  await enElMenu(page, 'Usuarios').click()
  await page.getByRole('button', { name: 'Nombrar un administrador de área' }).click()
  const ventana = page.getByRole('dialog')
  await ventana.getByLabel('Área').selectOption({ label: 'Ventas' })
  await ventana.getByLabel('Buscar persona').fill('Vendedor de')
  const vendedor = ventana.getByRole('checkbox', { name: 'Vendedor de Prueba' })
  if ((await vendedor.isChecked()) === administra) {
    await ventana.getByRole('button', { name: 'Cancelar' }).click()
  } else {
    await vendedor.setChecked(administra)
    await ventana.getByRole('button', { name: 'Guardar los administradores' }).click()
  }
  await expect(ventana).toHaveCount(0)
}
