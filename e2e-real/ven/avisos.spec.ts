import { ROLES } from '../support/roles'
import { entrar, expect, test } from '../support/test'

test('la campana cuenta los avisos sin leer; al marcarlos baja y quedan en Todos', async ({
  page,
}) => {
  await entrar(page, ROLES.ven)
  await page.getByRole('link', { name: 'Avisos: 3 sin leer' }).click()
  await expect(page.getByText('Aviso de prueba primero')).toBeVisible()
  // Todavía no hay pantalla de origen para este aviso: no puede haber un enlace que no lleve a nada.
  await expect(page.getByRole('link', { name: 'Aviso de prueba primero' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Marcar como leído: Aviso de prueba primero' }).click()
  await expect(page.getByRole('link', { name: 'Avisos: 2 sin leer' })).toBeVisible()
  await expect(page.getByText('Aviso de prueba primero')).toHaveCount(0)

  await page.getByRole('button', { name: 'Marcar todos como leídos' }).click()
  await expect(page.getByText('No tenés avisos sin leer')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Avisos', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Todos', exact: true }).click()
  await expect(page.getByText('Aviso de prueba primero')).toBeVisible()
})
