import { expect, test, type Page } from '@playwright/test'
import { depositoSimulado } from './support/depositoSimulado'
import { perfilDeposito } from './support/fixtures'
import { simularApi } from './support/mockApi'

type Mandados = { clave: string; body: unknown }[]

async function abrirDeposito(page: Page, permisos: string[], yaRecibidas = false) {
  const mandados: Mandados = []
  const sesion = { ...perfilDeposito(), permisos }
  const extra = depositoSimulado(mandados, yaRecibidas)
  await simularApi(page, { sesion, alEntrar: sesion, extra })
  await page.goto('./stock/deposito')
  return mandados
}

const TRABAJA = ['stock.deposito', 'stock.pegar_oblea']
const OPTICA = 'Óptica delantera izquierda'

test(
  'recibe la pieza que bajó del predio, le pega su oblea y la ubica en la estantería',
  { tag: ['@H-LOG-02', '@H-LOG-03', '@H-LOG-06'] },
  async ({ page }) => {
    const mandados = await abrirDeposito(page, TRABAJA)
    await expect(page.getByText('Trabajás en Centro.')).toBeVisible()

    await page.getByLabel(`Marcar ${OPTICA}`).check()
    await page.getByRole('button', { name: 'Recibir las marcadas' }).click()
    await expect(page.getByText('Pieza recibida.')).toBeVisible()
    await expect(page.getByRole('listitem', { name: OPTICA })).toHaveCount(0)

    await page.getByRole('tab', { name: 'Por ubicar' }).click()
    await page.getByRole('button', { name: new RegExp(OPTICA) }).click()
    const tarjeta = page.getByRole('article', { name: 'Recibir y etiquetar' })
    await expect(tarjeta.getByText('ZZ00000011')).toBeVisible()
    await tarjeta.getByLabel('Leer o tipear la oblea').fill('ZZ00000011')
    // La capacidad informa y no frena: sin lugares libres, se elige igual.
    await tarjeta.getByLabel('Su lugar en la estantería').selectOption('Estante 7 · 0 libres')
    await tarjeta.getByLabel('Estado').selectOption('Bueno')
    const confirmar = tarjeta.getByRole('button', { name: 'Confirmar y ubicar' })
    expect((await confirmar.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await confirmar.click()

    await expect(page.getByText('Quedó en Estante 7.')).toBeVisible()
    await expect(page.getByText('No quedan piezas por ubicar en Centro')).toBeVisible()
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
    expect(mandados).toEqual([
      { clave: 'POST /stock/deposito/suc-centro/recepciones', body: { piezas: ['pieza-1'] } },
      { clave: 'POST /stock/piezas/pieza-1/oblea', body: { codigo: 'ZZ00000011' } },
      {
        clave: 'POST /stock/piezas/pieza-1/ubicacion',
        body: { estanteria: 'est-1', estado_conservacion: 'bueno', observacion: null },
      },
    ])
  },
)

test(
  'la oblea que no es de la pieza no se toma: se ve el motivo y la pieza no se ubica',
  { tag: ['@H-LOG-03'] },
  async ({ page }) => {
    const mandados = await abrirDeposito(page, TRABAJA, true)
    await page.getByRole('tab', { name: 'Por ubicar' }).click()
    await page.getByRole('button', { name: new RegExp(OPTICA) }).click()
    const tarjeta = page.getByRole('article', { name: 'Recibir y etiquetar' })
    // La oblea del capot, leída sobre la óptica.
    await tarjeta.getByLabel('Leer o tipear la oblea').fill('ZZ00000012')
    await tarjeta.getByLabel('Su lugar en la estantería').selectOption({ index: 1 })
    await tarjeta.getByRole('button', { name: 'Confirmar y ubicar' }).click()

    await expect(
      tarjeta.getByText(
        'Esa oblea no es la que el ente le asignó a esta pieza: la suya es la ZZ00000011. No se pega.',
      ),
    ).toBeVisible()
    await expect(tarjeta.getByLabel('Etiquetada: todavía no')).toBeVisible()
    expect(mandados.map(({ clave }) => clave)).toEqual(['POST /stock/piezas/pieza-1/oblea'])

    await page.getByRole('button', { name: 'Volver a la lista' }).click()
    await expect(page.getByRole('listitem', { name: OPTICA })).toBeVisible()
  },
)

test(
  'la oblea perdida pide el motivo y deja la pieza solo para venta directa',
  { tag: ['@H-LOG-03'] },
  async ({ page }) => {
    const mandados = await abrirDeposito(page, TRABAJA, true)
    await page.getByRole('tab', { name: 'Por ubicar' }).click()
    await page.getByRole('button', { name: new RegExp(OPTICA) }).click()
    await page.getByRole('button', { name: 'La oblea se perdió' }).click()
    const ventana = page.getByRole('dialog')
    await ventana.getByLabel('Qué pasó').fill('Se despegó y se rompió')
    await ventana.getByRole('button', { name: 'Guardar' }).click()

    const tarjeta = page.getByRole('article', { name: 'Recibir y etiquetar' })
    await expect(
      tarjeta.getByText('Quedó registrada: la pieza queda solo para venta directa.'),
    ).toBeVisible()
    await expect(tarjeta.getByText('Solo para venta directa.', { exact: true })).toBeVisible()
    await expect(tarjeta.getByLabel('Leer o tipear la oblea')).toHaveCount(0)
    expect(mandados).toEqual([
      {
        clave: 'POST /stock/piezas/pieza-1/oblea/perdida',
        body: { motivo: 'Se despegó y se rompió' },
      },
    ])
  },
)

test('quien no trabaja en el depósito no lo ve en el menú ni lo abre por la dirección', async ({
  page,
}) => {
  await abrirDeposito(page, ['stock.consultar'])
  await expect(page.getByRole('heading', { name: 'No tenés permiso para ver esto' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Depósito', exact: true })).toHaveCount(0)
})
