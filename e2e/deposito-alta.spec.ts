import { expect, test, type Page } from '@playwright/test'
import { altaSimulada } from './support/altaSimulada'
import { depositoSimulado } from './support/depositoSimulado'
import { perfilDeposito } from './support/fixtures'
import { fotoDePrueba } from './support/foto'
import { simularApi } from './support/mockApi'

type Mandados = { clave: string; body: unknown }[]

async function abrirDeposito(page: Page, permisos: string[]) {
  const mandados: Mandados = []
  const sesion = { ...perfilDeposito(), permisos }
  const extra = { ...depositoSimulado(mandados), ...altaSimulada(mandados) }
  await simularApi(page, { sesion, alEntrar: sesion, extra })
  await page.goto('./stock/deposito')
  return mandados
}

async function buscarElVehiculo(page: Page, rp: string) {
  const boton = page.getByRole('button', { name: 'Dar de alta una pieza' })
  expect((await boton.boundingBox())?.height).toBeGreaterThanOrEqual(48)
  await boton.click()
  const ventana = page.getByRole('dialog', { name: 'Dar de alta una pieza' })
  await ventana.getByLabel('RP del vehículo').fill(rp)
  await ventana.getByRole('button', { name: 'Buscar el vehículo' }).click()
  return ventana
}

test(
  'da de alta una pieza sin documentación: se identifica por el RP, queda en su estantería y con su foto',
  { tag: ['@H-LOG-05', '@H-LOG-04'] },
  async ({ page }) => {
    const mandados = await abrirDeposito(page, ['stock.deposito'])
    const ventana = await buscarElVehiculo(page, '99001')
    await expect(ventana.getByText('Volkswagen Amarok 2016')).toBeVisible()
    await ventana
      .getByLabel('La pieza')
      .selectOption('Butaca delantera izquierda · sin documentación')
    await ventana.getByLabel('Estado').selectOption('Regular')
    await ventana.getByLabel('Observación (opcional)').fill('Tapizado roto')
    await ventana.getByLabel('Su lugar en la estantería (opcional)').selectOption({ index: 1 })
    const guardar = ventana.getByRole('button', { name: 'Dar de alta', exact: true })
    expect((await guardar.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await guardar.click()

    await expect(ventana.getByText('Pieza dada de alta.')).toBeVisible()
    await expect(ventana.getByText('RP 99001 · sin documentación')).toBeVisible()
    await expect(ventana.getByText('Centro · Estante 7')).toBeVisible()
    await ventana.getByLabel('Sacar una foto').setInputFiles(fotoDePrueba)
    await expect(ventana.getByText('Fotos: 1 de 3')).toBeVisible()
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
    expect(mandados).toEqual([
      {
        clave: 'POST /stock/deposito/suc-centro/piezas',
        body: {
          uuid: 'un-uuid',
          rp: 99001,
          pieza_catalogo: 'cat-2',
          estado_conservacion: 'regular',
          observacion: 'Tapizado roto',
          estanteria: 'est-1',
        },
      },
      { clave: 'POST /stock/piezas/pieza-9/fotos', body: null },
    ])
  },
)

test(
  'el RP que no existe y la pieza con documentación que ya está en el stock se explican con el motivo del servidor',
  { tag: ['@H-LOG-05'] },
  async ({ page }) => {
    await abrirDeposito(page, ['stock.deposito'])
    const ventana = await buscarElVehiculo(page, '5')
    await expect(ventana.getByText('No hay un vehículo con ese RP.')).toBeVisible()

    await ventana.getByLabel('RP del vehículo').fill('99001')
    await ventana.getByRole('button', { name: 'Buscar el vehículo' }).click()
    await ventana.getByLabel('La pieza').selectOption('Capot · ya hay 1 en el stock')
    await ventana.getByLabel('Estado').selectOption('Bueno')
    await ventana.getByRole('button', { name: 'Dar de alta', exact: true }).click()
    await expect(
      ventana.getByText(
        'Ese vehículo ya tiene esa pieza con documentación en el stock: recibila desde su lote.',
      ),
    ).toBeVisible()
  },
)

test(
  'quien solo pega obleas o solo mira no tiene el alta de pieza',
  { tag: ['@H-LOG-05'] },
  async ({ page }) => {
    await abrirDeposito(page, ['stock.pegar_oblea', 'stock.consultar_todo'])
    await expect(page.getByRole('tab', { name: 'Por ubicar' })).toBeVisible()
    await expect(page.getByRole('button', { name: /alta/i })).toHaveCount(0)
  },
)
