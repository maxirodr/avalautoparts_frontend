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

  // Lo que hayan hecho otras pruebas en la misma base cambia quién aparece: se elige en el momento
  // a alguien de la lista de personas que no está en lo que se ve.
  const visibles = (await tabla.getByRole('row').allInnerTexts()).join('\n')
  const personas = await page.getByLabel('Persona').locator('option').allInnerTexts()
  const ausente = personas.find(
    (nombre) => nombre.endsWith('de Prueba') && !visibles.includes(nombre),
  )
  expect(ausente, 'tiene que haber alguien en la lista que no esté en la tabla').toBeDefined()
  if (ausente === undefined) return

  await page.getByLabel('Persona').selectOption({ label: ausente })
  const ajenas = tabla
    .getByRole('row')
    .filter({ hasNotText: ausente })
    .filter({ has: page.getByRole('cell') })
  await expect(ajenas).toHaveCount(0)
  await expect(
    tabla
      .getByRole('row', { name: new RegExp(ausente) })
      .first()
      .or(page.getByText('No hay actividad con esos filtros')),
  ).toBeVisible()
})
