import { expect, test, type Page } from '@playwright/test'
import { perfilDeposito } from './support/fixtures'
import { simularApi } from './support/mockApi'
import { REMITO_QUE_LLEGA } from './support/remitosDatos'
import { remitosSimulados } from './support/remitosSimulados'

type Mandados = { clave: string; body: unknown }[]

async function abrirMovimientos(page: Page, permisos: string[], llega = false) {
  const mandados: Mandados = []
  const sesion = { ...perfilDeposito(), permisos }
  await simularApi(page, { sesion, alEntrar: sesion, extra: remitosSimulados(mandados, llega) })
  await page.goto('./stock/movimientos')
  return mandados
}

const alto = async (page: Page, name: string) =>
  (await page.getByRole('button', { name, exact: true }).boundingBox())?.height ?? 0
const OPTICA = 'Óptica delantera izquierda'
const BUTACA = 'Butaca delantera izquierda'

async function armar(page: Page) {
  await page.getByRole('link', { name: 'Armar un remito' }).click()
  await expect(page.getByLabel('Sale de')).toHaveValue('suc-centro')
  await page.getByLabel('Va a').selectOption('Ruta')
  await page.getByLabel(`Marcar ${OPTICA}`).check()
  await page.getByLabel('Marcar Capot').check()
  await page.getByLabel(`Marcar ${BUTACA}`).check()
  await expect(page.getByText('3 piezas marcadas')).toBeVisible()
  expect(await alto(page, 'Armar el remito')).toBeGreaterThanOrEqual(48)
  await page.getByRole('button', { name: 'Armar el remito' }).click()
  await expect(page.getByRole('heading', { name: 'Remito en preparación' })).toBeVisible()
}

test(
  'arma un remito, le saca una pieza mientras está en preparación y al despacharlo toma su número',
  { tag: ['@H-LOG-08'] },
  async ({ page }) => {
    const mandados = await abrirMovimientos(page, ['stock.mover'])
    await expect(page.getByText('No hay remitos para mostrar')).toBeVisible()
    await armar(page)
    await expect(page.getByText('3 (2 con documentación · 1 sin documentación)')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Imprimir el remito' })).toHaveCount(0)

    await page.getByRole('button', { name: 'Cambiar las piezas' }).click()
    await page.getByLabel('Marcar Capot').uncheck()
    await page.getByRole('button', { name: 'Guardar las piezas' }).click()
    await expect(page.getByText('Piezas del remito actualizadas.')).toBeVisible()
    await expect(page.getByRole('listitem', { name: 'Capot' })).toHaveCount(0)

    expect(await alto(page, 'Despachar y generar el remito')).toBeGreaterThanOrEqual(48)
    await page.getByRole('button', { name: 'Despachar y generar el remito' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Despachar' }).click()
    await expect(page.getByText('Remito RI-0001 generado: las piezas salieron.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Remito interno RI-0001' })).toBeVisible()
    // Cada pieza va con su RP, su oblea si la tiene, su estado y de dónde salió.
    const optica = page.getByRole('listitem', { name: OPTICA })
    for (const dato of ['RP 99001', 'ZZ00000011', 'Estado: Bueno', 'Centro · Estante 7']) {
      await expect(optica.getByText(dato)).toBeVisible()
    }
    await expect(page.getByText('RP 99001 · sin documentación')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Imprimir el remito' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cambiar las piezas' })).toHaveCount(0)
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)

    await page.getByRole('link', { name: 'Volver a los remitos' }).click()
    await expect(
      page.getByRole('link', { name: /RI-0001.*Despachado.*Centro → Ruta/ }),
    ).toBeVisible()
    expect(mandados).toEqual([
      {
        clave: 'POST /stock/remitos',
        body: {
          origen: 'suc-centro',
          destino: 'suc-ruta',
          piezas: ['pieza-1', 'pieza-2', 'pieza-3'],
        },
      },
      { clave: 'PUT /stock/remitos/:uuid/piezas', body: { piezas: ['pieza-1', 'pieza-3'] } },
      { clave: 'POST /stock/remitos/:uuid/despacho', body: null },
    ])
  },
)

test(
  'el remito que no va a salir se descarta: no tomó número y las piezas quedan libres',
  { tag: ['@H-LOG-08'] },
  async ({ page }) => {
    const mandados = await abrirMovimientos(page, ['stock.mover'])
    await armar(page)
    await page.getByRole('button', { name: 'Descartar el remito' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Descartar' }).click()
    await expect(
      page.getByText('Remito descartado: las piezas siguen donde estaban.'),
    ).toBeVisible()
    await expect(page.getByText('No hay remitos para mostrar')).toBeVisible()
    expect(mandados.map(({ clave }) => clave)).toEqual([
      'POST /stock/remitos',
      'DELETE /stock/remitos/:uuid',
    ])
  },
)

test(
  'en destino se confirma pieza por pieza: la que no llegó queda como diferencia con su motivo',
  { tag: ['@H-LOG-09'] },
  async ({ page }) => {
    const mandados = await abrirMovimientos(page, ['stock.recibir_movimiento'], true)
    await expect(page.getByRole('link', { name: 'Armar un remito' })).toHaveCount(0)
    await page.getByRole('link', { name: /RI-0004.*Ruta → Centro/ }).click()
    await expect(page.getByRole('heading', { name: 'Remito interno RI-0004' })).toBeVisible()

    const llego = page
      .getByRole('radiogroup', { name: `¿Llegó ${OPTICA}?` })
      .getByText('Llegó', { exact: true })
    expect((await llego.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await llego.click()
    await page.getByRole('button', { name: 'Confirmar la recepción' }).click()
    await expect(page.getByText('Decí si llegó o no llegó.')).toBeVisible()
    await page.getByRole('radiogroup', { name: '¿Llegó Capot?' }).getByText('No llegó').click()
    await page.getByLabel('Qué pasó con la pieza').fill('No vino en la camioneta')
    await expect(page.getByText('2 de 2 piezas confirmadas')).toBeVisible()
    await page.getByRole('button', { name: 'Confirmar la recepción' }).click()

    await expect(page.getByText('Recepción confirmada.')).toBeVisible()
    await expect(page.getByText('Recibido con diferencias')).toBeVisible()
    const capot = page.getByRole('listitem', { name: 'Capot' })
    await expect(capot.getByText('No llegó', { exact: true })).toBeVisible()
    await expect(capot.getByText('No vino en la camioneta')).toBeVisible()
    await expect(page.getByRole('radio')).toHaveCount(0)
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
    expect(mandados).toEqual([
      {
        clave: 'POST /stock/remitos/:uuid/recepcion',
        body: {
          lineas: [
            { pieza: 'pieza-1', llego: true },
            { pieza: 'pieza-2', llego: false, motivo: 'No vino en la camioneta' },
          ],
        },
      },
    ])
  },
)

test(
  'quien solo mira ve los remitos sin nada para cambiar; quien no tiene el permiso no entra',
  { tag: ['@H-LOG-08', '@H-LOG-09'] },
  async ({ page }) => {
    await abrirMovimientos(page, ['stock.consultar_todo'], true)
    await expect(page.getByRole('link', { name: 'Armar un remito' })).toHaveCount(0)
    await page.goto(`./stock/movimientos/${REMITO_QUE_LLEGA}`)
    await expect(page.getByRole('list', { name: 'Piezas del remito' })).toBeVisible()
    await expect(page.getByRole('radio')).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Confirmar|Despachar|Descartar/ })).toHaveCount(0)

    await page.unrouteAll()
    await abrirMovimientos(page, ['stock.consultar'])
    await expect(
      page.getByRole('heading', { name: 'No tenés permiso para ver esto' }),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'Movimientos', exact: true })).toHaveCount(0)
    await page.goto('./stock/movimientos/nuevo')
    await expect(
      page.getByRole('heading', { name: 'No tenés permiso para ver esto' }),
    ).toBeVisible()
  },
)
