import { expect, test, type Page } from '@playwright/test'
import { simularApi } from './support/mockApi'
import { perfilCon, VENDEDORA } from './support/ordenesDatos'
import { ordenesSimuladas, type Mundo } from './support/ordenesSimuladas'

type Mandados = { clave: string; body: unknown }[]

const PEDIDO = './ordenes/pedido?caso=caso-1&pieza=pieza-1'

async function abrir(page: Page, mundo: Mundo, permisos: string[]) {
  const mandados: Mandados = []
  const sesion = perfilCon(VENDEDORA, permisos)
  await simularApi(page, { sesion, alEntrar: sesion, extra: ordenesSimuladas(mandados, mundo) })
  await page.goto(PEDIDO)
  return mandados
}

const YA_HAY = {
  cantidad: 1,
  piezas: [
    {
      uuid: 'pieza-guardada',
      rp: 99020,
      oblea: null,
      vehiculo: { marca: 'Volkswagen', modelo: 'Saveiro', version: null, anio: 2014 },
      donde: 'Centro · Estante 7',
      equivalente: true,
      codigo_equivalencia: 'EQ-CAPOT',
    },
  ],
}

test(
  'si ya hay una igual o equivalente en el depósito, el pedido lo avisa con qué hay y dónde, y el vendedor decide seguir igual',
  { tag: ['@E2-ORD-06', '@H-VEN-08'] },
  async ({ page }) => {
    const mandados = await abrir(page, { stockDelCapot: YA_HAY }, [
      'stock.consultar',
      'ordenes.crear',
      'ordenes.ver_propias',
    ])
    const aviso = page.getByRole('status', { name: 'Ya hay en el depósito' })
    await expect(
      aviso.getByText('Ya hay una pieza igual o equivalente en el depósito.'),
    ).toBeVisible()
    await expect(
      aviso.getByRole('link', { name: 'RP 99020 · Volkswagen Saveiro 2014' }),
    ).toBeVisible()
    await expect(aviso.getByText('Centro · Estante 7')).toBeVisible()
    await expect(aviso.getByText('Equivalente · código EQ-CAPOT')).toBeVisible()
    // Avisa, no bloquea.
    const seguir = page.getByRole('button', { name: 'Seguir igual: enviar la orden al predio' })
    await expect(seguir).toBeEnabled()
    expect((await seguir.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
    await seguir.click()
    const hecho = page.getByRole('region', { name: 'Pedido cargado' })
    await expect(hecho.getByText('Pedido enviado al predio.')).toBeVisible()
    await expect(
      hecho.getByText(/Se pidió con el aviso de stock existente a la vista/),
    ).toBeVisible()
    expect(mandados.map(({ body }) => body)).toMatchObject([
      { pieza_uuid: 'pieza-1', seguir_igual: true },
    ])
  },
)

test(
  'quien solo consulta abre el selector de piezas y lanza la consulta al buscador, sin el pedido',
  { tag: ['@H-VEN-06'] },
  async ({ page }) => {
    await abrir(page, { puede: { consultar: true, pedir: false } }, [
      'stock.consultar',
      'ordenes.consultar',
    ])
    await expect(page.getByRole('heading', { name: 'Consultar al buscador' })).toBeVisible()
    await expect(page.getByLabel('Pieza por la que consultás')).toHaveValue('pieza-1')
    await expect(page.getByRole('button', { name: 'Enviar la orden al predio' })).toHaveCount(0)
    await expect(page.getByLabel('Cliente esperando')).toHaveCount(0)
    await page.getByRole('button', { name: 'Consultar al buscador' }).click()
    await expect(page.getByRole('dialog', { name: 'Consultar al buscador' })).toBeVisible()
  },
)
