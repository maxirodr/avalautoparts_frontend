import { COMPANIA, darDeAltaCaso } from '../support/casos'
import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

test.beforeEach(async ({ page }) => {
  await entrar(page, ROLES.adm)
})

test(
  'elige qué aviso recibe el tramitador, registra el retiro y queda qué se le avisó',
  { tag: ['@H-ADM-10'] },
  async ({ page }) => {
    await enElMenu(page, 'Compañías').click()
    await page.getByRole('link', { name: COMPANIA }).click()
    const aviso = page
      .getByRole('group', { name: 'Tramitador Ficticio' })
      .getByRole('checkbox', { name: 'Vehículo retirado' })
    await aviso.check()
    await page.getByRole('button', { name: 'Guardar a quién le llega' }).click()
    await expect(page.getByRole('button', { name: 'Guardar a quién le llega' })).toBeDisabled()
    await page.reload()
    await expect(aviso).toBeChecked()

    await darDeAltaCaso(page, 'ZZ221ZZ')
    await page.getByRole('button', { name: 'Registrar un movimiento' }).click()
    const ventana = page.getByRole('dialog')
    await ventana.getByLabel('Qué pasó').selectOption('Retirado')
    await ventana.getByRole('button', { name: 'Registrar' }).click()
    await expect(ventana).toHaveCount(0)
    await page.getByRole('link', { name: 'Avisos al tramitador' }).click()
    const avisos = page.getByRole('table', { name: 'Avisos al tramitador' })
    await expect(avisos).toContainText('el ZZ221ZZ ya se retiró')
    await expect(avisos).toContainText('tramitador@e2e.test')
  },
)

test('suma una compañía con su tramitador y ya se puede elegir en un caso', async ({ page }) => {
  await enElMenu(page, 'Compañías').click()
  await page.getByRole('button', { name: 'Sumar una compañía' }).click()
  await page.getByRole('dialog').getByLabel('Razón social').fill('Otra Aseguradora Ficticia')
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Otra Aseguradora Ficticia' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Sumar un tramitador' }).click()
  await page.getByRole('dialog').getByLabel('Nombre').fill('Otro Tramitador')
  await page.getByRole('dialog').getByLabel('Correo').fill('otro@e2e.test')
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByRole('table', { name: 'Tramitadores de la compañía' })).toContainText(
    'otro@e2e.test',
  )

  await enElMenu(page, 'Casos').click()
  await page.getByRole('link', { name: 'Nuevo caso' }).click()
  await page.getByLabel('Compañía').selectOption('Otra Aseguradora Ficticia')
  await page.getByLabel('Tramitador').selectOption('Otro Tramitador · otro@e2e.test')
})
