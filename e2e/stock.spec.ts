import { expect, test, type Page } from '@playwright/test'
import { perfilVendedor } from './support/fixtures'
import { responder, simularApi } from './support/mockApi'

const pieza = {
  uuid: 'pieza-1',
  nombre: 'Puerta delantera izquierda',
  rp: 99001,
  oblea: null,
  codigo_historico: null,
  vehiculo: {
    marca: 'Volkswagen',
    modelo: 'Amarok',
    version: null,
    anio: 2016,
    combustible: 'Diésel',
  },
  donde: 'vehiculo',
  grupo: 'suelta',
  ubicacion: 'Parque Industrial · D-2',
  situacion: 'puesta',
  confirmacion: 'sugerida',
  con_documentacion: true,
  estado_conservacion: null,
  pendiente_de_habilitacion: true,
  paso_del_tramite: null,
  foto_url: null,
  foto_url_miniatura: null,
  foto_es_del_vehiculo: false,
}

async function abrirStock(page: Page, permisos: string[]) {
  const perfil = { ...perfilVendedor(), permisos }
  await simularApi(page, {
    sesion: perfil,
    alEntrar: perfil,
    extra: {
      'GET /stock/mostrador/opciones': (route) =>
        responder(route, 200, {
          data: {
            piezas: [{ id: 1, nombre: pieza.nombre }],
            marcas: [{ id: 10, nombre: 'Volkswagen' }],
            modelos: [{ id: 22, nombre: 'Amarok', marca_id: 10 }],
            combustibles: ['Diésel'],
            ubicaciones: [{ id: 5, nombre: 'Parque Industrial' }],
          },
        }),
      'GET /stock/mostrador': (route) => {
        const hay = new URL(route.request().url()).searchParams.get('modelo_id') === '22'
        return responder(route, 200, {
          data: hay ? [pieza] : [],
          meta: { current_page: 1, last_page: 1, per_page: 25, total: hay ? 1 : 0 },
        })
      },
      'GET /stock/piezas/pieza-1': (route) =>
        responder(route, 200, {
          data: {
            ...pieza,
            vehiculo: { ...pieza.vehiculo, uuid: 'caso-1', dominio: 'ZZ999ZZ' },
            tiene_documento_propio: false,
            habilitacion: 'pendiente',
            observacion: null,
            fotos: [],
            fotos_del_vehiculo: [],
            historia: [],
          },
        }),
    },
  })
  await page.goto('./stock')
}

test('el vendedor contesta si la tiene, abre la ficha y al volver la búsqueda sigue', async ({
  page,
}) => {
  await abrirStock(page, ['stock.consultar', 'stock.ver_precios'])
  await page.getByLabel('¿Qué buscan?').fill('puerta delantera izquierda amarok')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Parque Industrial · D-2')).toBeVisible()
  await page.getByRole('link', { name: pieza.nombre }).click()
  await expect(page.getByText('RP 99001')).toBeVisible()
  await expect(page.getByText(/ZZ999ZZ/)).toBeVisible()
  // En esta entrega todavía no hay precios: no se muestra un lugar vacío para ellos.
  await expect(page.getByText(/precio|\$/i)).toHaveCount(0)
  await page.goBack()
  await expect(page.getByText('Parque Industrial · D-2')).toBeVisible()
  await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
})

test('quien no consulta el stock no lo ve en el menú ni lo abre por la dirección', async ({
  page,
}) => {
  await abrirStock(page, ['ventas.crear'])
  await expect(page.getByRole('heading', { name: 'No tenés permiso para ver esto' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Stock' })).toHaveCount(0)
})
