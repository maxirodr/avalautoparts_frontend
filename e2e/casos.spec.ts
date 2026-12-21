import { expect, test } from '@playwright/test'
import { fichaSimulada, manejadoresDeCasos } from './support/casosSimulados'
import { perfilAdministracion, perfilVendedor } from './support/fixtures'
import { simularApi } from './support/mockApi'

test('da de alta un caso desde la bandeja y le sube un papel y una foto', async ({ page }) => {
  const mandados: { clave: string; body: unknown }[] = []
  const sesion = perfilAdministracion()
  const extra = manejadoresDeCasos(fichaSimulada(), mandados)
  await simularApi(page, { sesion, alEntrar: sesion, extra })
  await page.goto('/casos')
  await expect(page.getByRole('rowheader', { name: '4012' })).toBeVisible()
  await page.getByRole('link', { name: 'Nuevo caso' }).click()

  await expect(page.getByRole('region', { name: 'RP que asigna el sistema' })).toContainText('4012')
  await page.getByLabel('Dominio').fill('ZZ999ZZ')
  await page.getByLabel('Marca', { exact: true }).selectOption('Marca Ficticia')
  await page.getByLabel('Modelo', { exact: true }).selectOption('Modelo Uno')
  await page.getByLabel('Tipo de caso').selectOption('04D')
  await page.getByLabel('Compañía').selectOption('Aseguradora Ficticia')
  await page.getByLabel('Tramitador').selectOption('Tramitador Ficticio · tramitador@e2e.test')
  await page.getByRole('button', { name: 'Dar de alta el caso' }).click()

  await expect(page.getByText('El caso quedó con el RP 4012.')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: 'RP 4012' })).toBeVisible()
  expect(mandados).toHaveLength(1)

  await page.getByRole('link', { name: 'Documentos y fotos' }).click()
  await page.getByRole('button', { name: 'Subir un documento' }).click()
  const ventana = page.getByRole('dialog')
  await ventana.getByLabel('Qué documento es').selectOption('Título de propiedad')
  await ventana.getByLabel('Archivo').setInputFiles({
    name: 'titulo.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4'),
  })
  await ventana.getByRole('button', { name: 'Subir' }).click()
  await expect(page.getByText('El documento quedó guardado.')).toBeVisible()

  await page
    .getByLabel('Sumar fotos')
    .setInputFiles({ name: 'frente.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('foto') })
  await expect(page.getByText('Se guardó 1 foto.')).toBeVisible()
  await expect(page.getByRole('img', { name: 'Foto 1 del vehículo' })).toBeVisible()
})

test('lo cargado a medias sigue ahí al recargar la página', async ({ page }) => {
  const sesion = perfilAdministracion()
  await simularApi(page, {
    sesion,
    alEntrar: sesion,
    extra: manejadoresDeCasos(fichaSimulada(), []),
  })
  await page.goto('/casos/nuevo')
  await page.getByLabel('Dominio').fill('ZZ123ZZ')
  await page.getByRole('button', { name: 'Guardar borrador' }).click()
  await expect(page.getByText('El borrador quedó guardado.')).toBeVisible()

  await page.reload()
  await expect(page.getByText('Seguís desde lo último que se guardó.')).toBeVisible()
  await expect(page.getByLabel('Dominio')).toHaveValue('ZZ123ZZ')
})

test('quien no ve los casos no tiene la entrada ni entra por la dirección', async ({ page }) => {
  const sesion = perfilVendedor()
  await simularApi(page, { sesion, alEntrar: sesion })
  await page.goto('/casos')
  await expect(page.getByRole('heading', { name: 'No tenés permiso para ver esto' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Casos' })).toHaveCount(0)
})
