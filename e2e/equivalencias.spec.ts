import { expect, test, type Page, type Route } from '@playwright/test'
import { equivalenciasSimuladas } from './support/equivalenciasSimuladas'
import { perfilVendedor } from './support/fixtures'
import { simularApi } from './support/mockApi'
import { dato, lista } from './support/respuestas'

type Mandados = { clave: string; body: unknown }[]

async function abrir(page: Page, permisos: string[], extra = {}) {
  const mandados: Mandados = []
  const perfil = { ...perfilVendedor(), permisos }
  await simularApi(page, {
    sesion: perfil,
    alEntrar: perfil,
    extra: { ...equivalenciasSimuladas(mandados), ...extra },
  })
  return mandados
}

test(
  'quien arma la tabla agrega un código con su rango de años, lo corrige y lo elimina',
  { tag: ['@E2-ORD-06', '@H-VEN-05'] },
  async ({ page }) => {
    const mandados = await abrir(page, ['stock.equivalencias'])
    await page.goto('./')
    await page.getByRole('link', { name: 'Equivalencias' }).click()
    await expect(page.getByRole('heading', { name: 'Códigos de equivalencia' })).toBeVisible()
    await expect(page.getByRole('row', { name: /EQ-PUERTA/ })).toContainText(
      'Volkswagen Amarok · 2010 a 2016',
    )

    const agregar = page.getByRole('button', { name: 'Agregar un código' })
    expect((await agregar.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await agregar.click()
    const alta = page.getByRole('dialog', { name: 'Nuevo código de equivalencia' })
    await alta.getByLabel('Código').fill('EQ-OPTICA')
    await alta.getByLabel('Pieza').selectOption({ label: 'Óptica delantera izquierda' })
    const renglon = alta.getByRole('group', { name: 'Modelo 1' })
    await renglon.getByLabel('Modelo', { exact: true }).selectOption({ label: 'Saveiro' })
    await renglon.getByLabel('Desde el año').fill('2016')
    await renglon.getByLabel('Hasta el año').fill('2012')
    await alta.getByRole('button', { name: 'Guardar' }).click()
    // El rango lo decide el servidor, y su motivo queda en el campo.
    await expect(
      renglon.getByText('El año «desde» no puede ser mayor que el «hasta».'),
    ).toBeVisible()
    await renglon.getByLabel('Desde el año').fill('2012')
    await renglon.getByLabel('Hasta el año').fill('2016')
    await alta.getByRole('button', { name: 'Guardar' }).click()
    await expect(page.getByText('Se agregó el código de equivalencia.')).toBeVisible()
    await expect(page.getByRole('row', { name: /EQ-OPTICA/ })).toContainText(
      'Volkswagen Saveiro · 2012 a 2016',
    )
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)

    await page.getByRole('button', { name: 'Editar el código EQ-OPTICA' }).click()
    const edicion = page.getByRole('dialog', { name: 'Editar el código EQ-OPTICA' })
    await edicion.getByRole('button', { name: 'Sumar otro modelo' }).click()
    const otro = edicion.getByRole('group', { name: 'Modelo 2' })
    await otro.getByLabel('Modelo', { exact: true }).selectOption({ label: 'Amarok' })
    await otro.getByLabel('Desde el año').fill('2014')
    await otro.getByLabel('Hasta el año').fill('2014')
    await edicion.getByRole('button', { name: 'Guardar' }).click()
    await expect(page.getByText('Se guardó el código de equivalencia.')).toBeVisible()
    await expect(page.getByRole('row', { name: /EQ-OPTICA/ })).toContainText(
      'Volkswagen Amarok · 2014',
    )

    await page.getByRole('button', { name: 'Eliminar el código EQ-PUERTA' }).click()
    await page
      .getByRole('dialog', { name: 'Eliminar el código EQ-PUERTA' })
      .getByRole('button', { name: 'Eliminar el código' })
      .click()
    await expect(page.getByText('Se eliminó el código de equivalencia.')).toBeVisible()
    await expect(page.getByRole('row', { name: /EQ-PUERTA/ })).toHaveCount(0)
    expect(mandados.map(({ clave }) => clave)).toEqual([
      'POST /stock/equivalencias',
      'POST /stock/equivalencias',
      'PUT /stock/equivalencias/:uuid',
      'DELETE /stock/equivalencias/:uuid',
    ])
    // La edición manda la lista entera de modelos, sin el uuid.
    expect(mandados[2]?.body).toEqual({
      codigo: 'EQ-OPTICA',
      pieza_catalogo_id: 2,
      descripcion: null,
      modelos: [
        { modelo_id: 23, anio_desde: 2012, anio_hasta: 2016, nota: null },
        { modelo_id: 22, anio_desde: 2014, anio_hasta: 2014, nota: null },
      ],
    })
  },
)

test(
  'quien solo consulta el stock ve los códigos y los busca, sin poder cambiarlos; sin permiso no entra',
  { tag: ['@H-VEN-05'] },
  async ({ page }) => {
    await abrir(page, ['stock.consultar'])
    await page.goto('./stock/equivalencias')
    await expect(page.getByRole('row', { name: /EQ-PUERTA/ })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Agregar un código' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Editar|Eliminar/ })).toHaveCount(0)
    const buscador = page.getByRole('search')
    await buscador.getByLabel('Código').fill('OTRO')
    await buscador.getByRole('button', { name: 'Buscar' }).click()
    await expect(page.getByText('Ningún código coincide con esa búsqueda')).toBeVisible()

    await abrir(page, ['ventas.crear'])
    await page.goto('./stock/equivalencias')
    await expect(
      page.getByRole('heading', { name: 'No tenés permiso para ver esto' }),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'Equivalencias' })).toHaveCount(0)
  },
)

const PUERTA = {
  uuid: 'pieza-1',
  nombre: 'Puerta delantera izquierda',
  rp: 99001,
  oblea: null,
  codigo_historico: null,
  vehiculo: { marca: 'Volkswagen', modelo: 'Amarok', version: null, anio: 2016, combustible: null },
  donde: 'vehiculo',
  grupo: 'suelta',
  ubicacion: 'Parque Industrial · D-2',
  situacion: 'puesta',
  confirmacion: 'confirmada',
  con_documentacion: true,
  estado_conservacion: null,
  pendiente_de_habilitacion: false,
  paso_del_tramite: null,
  foto_url: null,
  foto_url_miniatura: null,
  foto_es_del_vehiculo: false,
}
const DE_OTRO_MODELO = {
  ...PUERTA,
  uuid: 'pieza-2',
  rp: 99050,
  vehiculo: { ...PUERTA.vehiculo, modelo: 'Saveiro', anio: 2014 },
  donde: 'estanteria',
  ubicacion: 'Centro · Estante 7',
  situacion: 'en_estanteria',
}

test(
  'en el mostrador, con la pieza, el modelo y el año aparecen también las equivalentes de otros modelos',
  { tag: ['@H-VEN-05', '@H-VEN-08'] },
  async ({ page }) => {
    const pedidas: string[] = []
    await abrir(page, ['stock.consultar'], {
      'GET /stock/mostrador/opciones': (route: Route) =>
        dato({
          piezas: [{ id: 1, nombre: PUERTA.nombre }],
          marcas: [{ id: 10, nombre: 'Volkswagen' }],
          modelos: [{ id: 22, nombre: 'Amarok', marca_id: 10 }],
          combustibles: [],
          ubicaciones: [],
        })(route),
      'GET /stock/mostrador': lista([PUERTA]),
      'GET /stock/mostrador/equivalentes': (route: Route) => {
        pedidas.push(new URL(route.request().url()).search)
        return lista([DE_OTRO_MODELO])(route)
      },
    })
    await page.goto('./stock')
    await page.getByLabel('¿Qué buscan?').fill('puerta delantera izquierda amarok 2016')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('table', { name: 'Piezas', exact: true })).toContainText('RP 99001')
    const equivalentes = page.getByRole('region', { name: 'Equivalentes de otros modelos' })
    await expect(equivalentes.getByRole('table', { name: 'Piezas equivalentes' })).toContainText(
      'Centro · Estante 7',
    )
    await expect(equivalentes).toContainText('RP 99050')
    expect(pedidas).toEqual(['?pieza_catalogo_id=1&modelo_id=22&anio=2016&page=1'])
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
    await equivalentes.getByRole('link', { name: 'Ver los códigos de equivalencia' }).click()
    await expect(page.getByRole('heading', { name: 'Códigos de equivalencia' })).toBeVisible()
  },
)
