import { expect, test, type Page } from '@playwright/test'
import { fichaSimulada } from './support/fichaSimulada'
import { perfilDeposito } from './support/fixtures'
import { logisticaSimulada } from './support/logisticaSimulada'
import { simularApi } from './support/mockApi'
import { manejadoresDeTraslados } from './support/trasladosSimulados'

type Mandados = { clave: string; body: unknown }[]
const HISTORIAS = ['@E2-CAS-01', '@H-LOG-14', '@H-LOG-22', '@H-SUP-17']

async function abrir(page: Page, permisos: string[], opciones: { fallan?: boolean } = {}) {
  const mandados: Mandados = []
  const sesion = { ...perfilDeposito(), permisos }
  await simularApi(page, {
    sesion,
    alEntrar: sesion,
    extra: {
      ...manejadoresDeTraslados(fichaSimulada(), mandados),
      ...logisticaSimulada(mandados, opciones),
    },
  })
  await page.goto('./logistica')
  await expect(page.getByRole('rowheader', { name: '4012' })).toBeVisible()
  return mandados
}

test(
  'quien organiza los movimientos ve cuánto le queda a cada vehículo y sus pedidos a las grúas, sin decidir',
  { tag: HISTORIAS },
  async ({ page }) => {
    await abrir(page, ['casos.logistica'])
    const fila = page.getByRole('row', { name: /4012/ })
    await expect(fila.getByText('Le quedan 8 piezas de 20')).toBeVisible()
    await expect(fila.getByText('60 % desarmado')).toBeVisible()
    await expect(fila.getByText('2 órdenes abiertas')).toBeVisible()
    await expect(fila.getByText('Sin pedidos a las grúas')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Los más desarmados' })).toContainText('RP 4099')
    await expect(page.getByRole('region', { name: 'Lugares libres' })).toContainText('La Loma')
    await expect(page.getByRole('button', { name: /Mandar al desarme de interior/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Mandar a compactar/ })).toHaveCount(0)
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
  },
)

test(
  'con su permiso manda el vehículo al desarme de interior: sale el pedido a las grúas con su responsable',
  { tag: HISTORIAS },
  async ({ page }) => {
    const mandados = await abrir(page, ['casos.logistica', 'casos.mandar_desarmar'])
    const mandar = page.getByRole('button', { name: 'Mandar al desarme de interior: RP 4012' })
    expect((await mandar.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await expect(page.getByRole('button', { name: /Mandar a compactar/ })).toHaveCount(0)
    await mandar.click()
    const ventana = page.getByRole('dialog', { name: 'Mandar al desarme de interior: RP 4012' })
    await expect(ventana.getByText(/sale solo el pedido a las grúas/)).toBeVisible()
    await ventana.getByLabel(/Nota/).fill('Terminarlo esta semana')
    await ventana.getByRole('button', { name: 'Mandarlo al desarme de interior' }).click()

    await expect(
      page.getByText(
        'Quedó mandado al desarme de interior. Se generó el pedido a las grúas para llevarlo.',
      ),
    ).toBeVisible()
    const fila = page.getByRole('row', { name: /4012/ })
    await expect(fila.getByText('Tomado')).toBeVisible()
    await expect(fila.getByText(/lo lleva Gruista Prueba/)).toBeVisible()
    await expect(fila.getByText('Esperando que lo lleven')).toBeVisible()
    await expect(mandar).toHaveCount(0)
    expect(mandados).toMatchObject([
      {
        clave: 'POST desarme-interior',
        body: { estructura: null, nota: 'Terminarlo esta semana' },
      },
    ])
  },
)

test(
  'con su permiso lo manda a compactar con «¿está seguro?» y motivo: sigue ocupando su lugar',
  { tag: [...HISTORIAS, '@E2-STK-05'] },
  async ({ page }) => {
    const mandados = await abrir(page, ['casos.logistica', 'stock.compactar'])
    await expect(page.getByRole('button', { name: /Mandar al desarme de interior/ })).toHaveCount(0)
    await page.getByRole('button', { name: 'Mandar a compactar RP 4012' }).click()
    const ventana = page.getByRole('dialog', { name: '¿Está seguro de compactarlo?' })
    await expect(ventana.getByText('Todavía tiene 8 piezas puestas: se van con él.')).toBeVisible()
    const si = ventana.getByRole('button', { name: 'Sí, marcarlo listo para compactar' })
    await si.click()
    await expect(ventana.getByText(/Decí por qué se compacta/)).toBeVisible()
    await ventana.getByLabel('Por qué se compacta').fill('No vale la pena desarmarlo')
    await si.click()

    const fila = page.getByRole('row', { name: /4012/ })
    await expect(
      fila.getByText('Sigue ocupando su lugar (La Loma · T-1) hasta que se lo lleven.'),
    ).toBeVisible()
    await expect(page.getByText(/qued[óo] libre/i)).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Mandar a compactar/ })).toHaveCount(0)
    expect(mandados).toMatchObject([
      {
        clave: 'POST compactar',
        body: { desde: 'logistica', confirmada: true, motivo: 'No vale la pena desarmarlo' },
      },
    ])
  },
)

test(
  'si fallan las lecturas de las órdenes, los vehículos y los lugares libres siguen a la vista y avisa qué faltó',
  { tag: HISTORIAS },
  async ({ page }) => {
    await abrir(page, ['casos.logistica', 'casos.mandar_desarmar'], { fallan: true })
    await expect(page.getByRole('region', { name: 'Lugares libres' })).toContainText('La Loma')
    await expect(
      page.getByText(
        'No se pudo cargar cuánto le queda por desarmar a cada vehículo ni sus pedidos a las grúas.',
      ),
      // Un error del servidor se reintenta antes de darlo por perdido.
    ).toBeVisible({ timeout: 20_000 })
    await expect(page.getByText('No se pudo cargar la lista de los más desarmados.')).toBeVisible({
      timeout: 20_000,
    })
    await expect(page.getByText(/El servidor no respondió\./).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Reintentar' }).first()).toBeVisible()
  },
)
