import { expect, test } from '@playwright/test'
import { perfilVendedor } from './support/fixtures'
import { responder, simularApi } from './support/mockApi'
import { manejadoresDeTramites, perfilAdministracion } from './support/tramitesSimulados'

test('administración envía la baja, importa la planilla del ente y la finaliza', async ({
  page,
}) => {
  const sesion = perfilAdministracion()
  await simularApi(page, { sesion, alEntrar: sesion, extra: manejadoresDeTramites() })
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Trámites' })
    .click()
  await page.getByRole('link', { name: 'RP 100' }).click()
  await page.getByRole('button', { name: 'Registrar el envío al ente' }).click()
  await expect(page.getByText('El envío quedó registrado.')).toBeVisible()

  await page.getByRole('link', { name: 'Importar la planilla del ente' }).click()
  await page.getByRole('button', { name: 'Subir la planilla' }).click()
  await page.getByLabel('Archivo').setInputFiles({
    name: 'planilla.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF'),
  })
  await page.getByRole('button', { name: 'Subir', exact: true }).click()
  await expect(page.getByText('La planilla se leyó completa.')).toBeVisible()

  await page.getByRole('button', { name: 'Confirmar y asignar 1 obleas' }).click()
  const pregunta = page.getByRole('dialog', { name: 'Antes de seguir' })
  await expect(pregunta.getByText('Falta la constancia del ingeniero.')).toBeVisible()
  await pregunta.getByRole('button', { name: 'Sí, seguir' }).click()
  await expect(page.getByText('Se cargó 1 oblea.')).toBeVisible()

  await page.getByRole('link', { name: 'Volver al trámite' }).click()
  await page.getByRole('button', { name: 'Registrar la aprobación' }).click()
  await page.getByRole('button', { name: 'Finalizar el trámite' }).click()
  await expect(page.getByText('El trámite quedó finalizado.')).toBeVisible()
})

test('el vendedor pide un trámite urgente y no llega a la bandeja', async ({ page }) => {
  const sesion = { ...perfilVendedor(), permisos: ['ventas.crear', 'tramites.pedir_urgente'] }
  await simularApi(page, {
    sesion,
    alEntrar: sesion,
    extra: {
      'POST /tramites/pedidos-urgentes': (route) =>
        responder(route, 201, {
          data: { uuid: 'ped-1' },
          message: 'Le avisamos a administración.',
        }),
    },
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'Pedir urgente' }).click()
  await page.getByLabel('RP del vehículo').fill('100')
  await page.getByRole('button', { name: 'Pedir urgente' }).click()
  await expect(page.getByText('Le avisamos a administración.')).toBeVisible()

  await page.goto('/tramites')
  await expect(page.getByRole('heading', { name: 'No tenés permiso para ver esto' })).toBeVisible()
})
