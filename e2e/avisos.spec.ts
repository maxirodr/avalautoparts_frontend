import { expect, test } from '@playwright/test'
import { manejadoresDeAvisos } from './support/avisosSimulados'
import { perfilAdministrador, perfilVendedor } from './support/fixtures'
import { responder, simularApi } from './support/mockApi'

test('la campana lleva a la bandeja y el número baja al marcar como leído', async ({ page }) => {
  const sesion = perfilVendedor()
  await simularApi(page, { sesion, alEntrar: sesion, extra: manejadoresDeAvisos() })
  await page.goto('/')
  await page.getByRole('link', { name: 'Avisos: 2 sin leer' }).click()
  await page.getByRole('button', { name: 'Marcar como leído: Primer aviso de prueba' }).click()

  await expect(page.getByRole('link', { name: 'Avisos: 1 sin leer' })).toBeVisible()
  await expect(page.getByText('Primer aviso de prueba')).toHaveCount(0)
  await page.getByRole('button', { name: 'Marcar todos como leídos' }).click()
  await expect(page.getByText('No tenés avisos sin leer')).toBeVisible()
  await page.getByRole('button', { name: 'Todos', exact: true }).click()
  await expect(page.getByText('Primer aviso de prueba')).toBeVisible()
})

test('en Mi cuenta se activa recibir los avisos por correo', async ({ page }) => {
  const sesion = perfilVendedor()
  let recibe = false
  await simularApi(page, {
    sesion,
    alEntrar: sesion,
    extra: {
      'GET /avisos/mi-correo': (route) =>
        responder(route, 200, { data: { recibir_email: recibe } }),
      'PUT /avisos/mi-correo': (route) => {
        recibe = true
        return responder(route, 200, {
          data: { recibir_email: true },
          message: 'Vas a recibir tus avisos también por correo.',
        })
      },
    },
  })
  await page.goto('/mi-cuenta')
  const correo = page.getByRole('checkbox', { name: 'Recibir mis avisos también por correo' })
  await correo.click()
  await expect(page.getByText('Vas a recibir tus avisos también por correo.')).toBeVisible()
  await expect(correo).toBeChecked()
})

test('los textos de los avisos se cambian desde su pantalla', async ({ page }) => {
  const perfil = perfilAdministrador()
  const sesion = { ...perfil, permisos: [...perfil.permisos, 'parametros.editar'] }
  const plantilla = {
    uuid: 'pla-1',
    tipo_aviso: 'prueba',
    nombre: 'Retiro del vehículo',
    canal: 'email',
    asunto: 'Se retiró el {dominio}',
    cuerpo: 'Hola',
    activo: true,
  }
  let mandado: unknown = null
  await simularApi(page, {
    sesion,
    alEntrar: sesion,
    extra: {
      'GET /avisos/plantillas': (route) => responder(route, 200, { data: [plantilla] }),
      'PUT /avisos/plantillas/pla-1': (route, body) => {
        mandado = body
        return responder(route, 200, { data: plantilla, message: 'Se guardó el texto del aviso.' })
      },
    },
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'Textos de avisos' }).click()
  await page.getByRole('button', { name: 'Editar el texto de Retiro del vehículo' }).click()
  await page.getByRole('textbox', { name: 'Texto' }).fill('Buen día')
  await page.getByRole('button', { name: 'Guardar el texto' }).click()

  await expect(page.getByText('Se guardó el texto del aviso.')).toBeVisible()
  expect(mandado).toEqual({ asunto: 'Se retiró el {dominio}', cuerpo: 'Buen día', activo: true })
})
