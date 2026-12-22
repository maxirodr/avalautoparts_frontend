import { probarActividad } from '../support/actividad'
import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

probarActividad(ROLES.sup, 'H-SUP-24')

test('supervision filtra por cualquier persona, aunque no aparezca en lo que está viendo', async ({
  page,
}) => {
  await entrar(page, ROLES.sup)
  await enElMenu(page, 'Actividad').click()
  await page.getByRole('button', { name: 'Toda la actividad' }).click()
  const tabla = page.getByRole('table', { name: 'Registro de actividad' })
  await expect(tabla.getByRole('row', { name: /Supervisión de Prueba/ }).first()).toBeVisible()
  await expect(tabla.getByRole('row', { name: /Solo Lectura de Prueba/ })).toHaveCount(0)

  await page.getByLabel('Persona').selectOption({ label: 'Solo Lectura de Prueba' })
  await expect(page.getByText('No hay actividad con esos filtros')).toBeVisible()
})
