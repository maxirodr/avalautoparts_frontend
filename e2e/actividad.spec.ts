import { expect, test } from '@playwright/test'
import { perfilVendedor } from './support/fixtures'
import { responder, simularApi } from './support/mockApi'

const REGISTRO = {
  id: 1,
  fecha: '2026-10-06T10:12:00Z',
  persona: { uuid: 'per-1', nombre: 'Persona Prueba' },
  accion: 'auth.login',
  descripcion: 'Entró al sistema',
  resultado: 'ok',
  excepcion: false,
  ingreso: true,
  desde: { ip: '127.0.0.1', dispositivo: 'Mozilla/5.0 (Windows NT 10.0)', sucursal: 'Centro' },
  entidad: null,
  entidad_uuid: null,
  detalle: null,
}

test('filtra la actividad y baja el Excel con esos filtros', async ({ page }) => {
  const sesion = { ...perfilVendedor(), permisos: ['identidad.ver_actividad'] }
  let exportado = ''
  await simularApi(page, {
    sesion,
    alEntrar: sesion,
    extra: {
      'GET /identidad/actividad': (route) => {
        const ingresos = new URL(route.request().url()).searchParams.get('categoria') === 'ingresos'
        const data = ingresos ? [REGISTRO] : []
        return responder(route, 200, {
          data,
          meta: { current_page: 1, per_page: 25, total: data.length, last_page: 1 },
        })
      },
      'GET /identidad/actividad/personas': (route) =>
        responder(route, 200, { data: [REGISTRO.persona] }),
      'GET /identidad/actividad/acciones': (route) => responder(route, 200, { data: [] }),
      'GET /identidad/actividad/exportar': (route) => {
        exportado = new URL(route.request().url()).search
        return route.fulfill({
          status: 200,
          headers: { 'Content-Disposition': 'attachment; filename="registro-de-actividad.xlsx"' },
          body: 'PK',
        })
      },
    },
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'Actividad' }).click()
  await expect(page.getByText('No hay actividad con esos filtros')).toBeVisible()
  await page.getByRole('button', { name: 'Ingresos al sistema' }).click()
  await expect(page.getByText('Entró al sistema')).toBeVisible()

  const bajando = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar a Excel' }).click()
  expect((await bajando).suggestedFilename()).toBe('registro-de-actividad.xlsx')
  expect(exportado).toBe('?categoria=ingresos')
})

test('quien no tiene el permiso no ve Actividad ni llega por la dirección', async ({ page }) => {
  await simularApi(page, { sesion: perfilVendedor(), alEntrar: perfilVendedor() })
  await page.goto('/actividad')

  await expect(page.getByRole('heading', { name: 'No tenés permiso para ver esto' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Actividad' })).toHaveCount(0)
})
