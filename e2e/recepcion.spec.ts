import { expect, test, type Page } from '@playwright/test'
import { fotoDePrueba } from './support/foto'
import type { PerfilE2E } from './support/fixtures'
import { simularApi } from './support/mockApi'
import { perfilReceptor, simularPredio } from './support/predioSimulado'

async function abrirRecepcion(page: Page) {
  const api: { sesion: PerfilE2E | null; alEntrar: PerfilE2E } = {
    sesion: perfilReceptor(),
    alEntrar: perfilReceptor(),
  }
  const predio = simularPredio(() => api.sesion)
  await simularApi(page, Object.assign(api, { extra: predio.extra }))
  await page.goto('./recepcion')
  return { api, predio }
}

async function llegarAlCierre(page: Page, patente = 'ZZ999ZZ') {
  await page.getByLabel('Patente del vehículo que llega').fill(patente)
  await page.getByRole('button', { name: 'Buscar' }).click()
  await page.getByRole('button', { name: /D-2/ }).click()
}

test('recibe un vehículo: veredicto, lugar, lo que falta, la foto y el comentario', async ({
  page,
}) => {
  const { predio } = await abrirRecepcion(page)
  await llegarAlCierre(page)
  await expect(page.getByRole('heading', { name: 'Apto para desarmar' })).toBeVisible()
  await expect(page.getByRole('button', { name: /D-1/ })).toBeDisabled()

  await page.getByRole('button', { name: 'Marcar una pieza' }).click()
  await page
    .getByRole('listitem', { name: 'Faro derecho' })
    .getByRole('button', { name: 'Falta' })
    .click()
  await page.getByRole('button', { name: 'Listo' }).click()
  await page.getByRole('button', { name: /Seguir/ }).click()
  await page.getByLabel(/Sacar foto/).setInputFiles(fotoDePrueba)
  await expect(page.getByRole('img', { name: 'Foto 1' })).toBeVisible()
  await page.getByLabel('Comentario del receptor').fill('Bajó de la batea')
  await page.getByRole('button', { name: 'Dar por recibido' }).click()

  await expect(page.getByText(/^Recibido\./)).toBeVisible()
  await expect(page.getByRole('link', { name: /sin enviar/ })).toHaveCount(0)
  expect(predio.llegaron[0]?.body).toMatchObject({
    caso_uuid: 'caso-1',
    diferencias: [{ pieza_uuid: 'pieza-1', tipo: 'falta' }],
    comentario: 'Bajó de la batea',
  })
  expect(predio.llegaron[1]?.ruta).toMatch(/\/fotos$/)
})

test('lo que el sistema rechaza se corrige y vuelve a salir, sin cargar todo de nuevo', async ({
  page,
}) => {
  const { predio } = await abrirRecepcion(page)
  predio.rechazo = 'El sector D-2 está completo. Elegí otro.'
  await llegarAlCierre(page)
  await page.getByRole('button', { name: /Seguir/ }).click()
  await page.getByLabel('Comentario del receptor').fill('No perder esto')
  await page.getByRole('button', { name: 'Dar por recibido' }).click()
  await expect(page.getByText(predio.rechazo)).toBeVisible()

  predio.rechazo = null
  await page.getByRole('link', { name: '1 sin enviar' }).click()
  await page.getByRole('link', { name: 'Corregir' }).click()
  await page.getByRole('button', { name: /Seguir/ }).click()
  await expect(page.getByLabel('Comentario del receptor')).toHaveValue('No perder esto')
  await page.getByRole('button', { name: 'Dar por recibido' }).click()
  await expect(page.getByText(/^Recibido\./)).toBeVisible()
  expect(predio.llegaron).toHaveLength(1)
})

test('en un celular compartido, lo de una persona no se ve ni se envía con la sesión de otra', async ({
  page,
}) => {
  const { api, predio } = await abrirRecepcion(page)
  predio.rechazo = 'El sector D-2 está completo.'
  await llegarAlCierre(page)
  await page.getByRole('button', { name: /Seguir/ }).click()
  await page.getByRole('button', { name: 'Dar por recibido' }).click()
  await expect(page.getByRole('link', { name: '1 sin enviar' })).toBeVisible()

  await page.getByRole('button', { name: /Receptora Prueba/ }).click()
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await expect(page.getByRole('dialog', { name: 'Hay cargas sin enviar' })).toBeVisible()
  await page.getByRole('button', { name: 'Cerrar sesión igual' }).click()
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()

  predio.rechazo = null
  api.sesion = perfilReceptor({ uuid: 'e2e-otra', nombre: 'Otra Prueba' })
  await page.goto('./sin-enviar')
  await expect(page.getByText('No queda nada sin enviar')).toBeVisible()
  expect(predio.llegaron).toHaveLength(0)

  api.sesion = perfilReceptor()
  await page.goto('./sin-enviar')
  await expect(page.getByText(/Recepción de RP 99001/)).toBeVisible()
})

test('sin el permiso de recibir no aparece en el menú ni se abre por la dirección', async ({
  page,
}) => {
  const perfil = perfilReceptor({ permisos: ['stock.consultar'] })
  await simularApi(page, { sesion: perfil, alEntrar: perfil })
  await page.goto('./recepcion')
  await expect(page.getByRole('heading', { name: 'No tenés permiso para ver esto' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Recepción' })).toHaveCount(0)
})
