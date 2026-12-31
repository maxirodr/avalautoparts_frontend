import { expect, test, type Page } from '@playwright/test'
import { simularApi } from './support/mockApi'
import { DESARMADOR, orden, perfilCon, VENDEDORA, type OrdenSimulada } from './support/ordenesDatos'
import { ordenesSimuladas } from './support/ordenesSimuladas'

type Mandados = { clave: string; body: unknown }[]

const SUPERVISORA = { uuid: 'e2e-usuario-supervision', nombre: 'Supervisión Prueba' }
const HACE_3_HORAS = new Date(Date.now() - 3 * 60 * 60_000).toISOString()

const delTablero = (): OrdenSimulada[] => [
  orden('orden-1', 'capot', { cliente_esperando: true }),
  orden('orden-2', 'paragolpes', {
    estado: 'en_desarme',
    demorada: true,
    asignada_a: DESARMADOR,
    pedida_at: HACE_3_HORAS,
  }),
  orden('orden-3', 'motor', {
    estado: 'rechazada',
    abierta: false,
    area_etiqueta: 'Desarme de interior',
    rechazo: {
      motivo: 'no_esta',
      motivo_etiqueta: 'No está en el vehículo',
      comentario: 'Ya lo habían sacado',
      foto: null,
      corrige_stock: true,
      ajuste: 'pendiente',
      ajuste_etiqueta: 'Corrige el stock · espera aprobación',
      autorizacion_uuid: 'autorizacion-1',
    },
  }),
]

async function abrir(page: Page, quien: typeof VENDEDORA, permisos: string[]) {
  const mandados: Mandados = []
  const sesion = perfilCon(quien, permisos)
  await simularApi(page, {
    sesion,
    alEntrar: sesion,
    extra: ordenesSimuladas(mandados, { ordenes: delTablero() }),
  })
  await page.goto('./ordenes')
  return mandados
}

const fila = (page: Page, pieza: string) => page.locator('tbody tr', { hasText: pieza })

test(
  'el vendedor sigue sus órdenes: en qué está cada una, quién la tiene, hace cuánto y por qué se rechazó',
  { tag: ['@H-VEN-10', '@H-PRE-16'] },
  async ({ page }) => {
    await abrir(page, VENDEDORA, ['ordenes.ver_propias'])
    await expect(page.getByRole('heading', { name: 'Órdenes de desarme' })).toBeVisible()
    await expect(
      page.getByText('Las órdenes que pediste, con hace cuánto está cada una.'),
    ).toBeVisible()
    const capot = fila(page, 'Capot')
    await expect(capot.getByText('RP 99001')).toBeVisible()
    await expect(capot.getByText('Parque Industrial · D-2')).toBeVisible()
    await expect(capot.getByText('Pedida', { exact: true })).toBeVisible()
    await expect(capot.getByText('Cliente esperando')).toBeVisible()
    await expect(capot.getByText('Sin tomar')).toBeVisible()
    await expect(capot.getByText('40 min')).toBeVisible()
    const paragolpes = fila(page, 'Paragolpes trasero')
    await expect(paragolpes.getByText('En desarme')).toBeVisible()
    await expect(paragolpes.getByText('Desarmador Prueba')).toBeVisible()
    await expect(paragolpes.getByText('3 h')).toBeVisible()
    // Reasignar y la columna de quién la pidió son de quien ve las de todos.
    await expect(page.getByRole('button', { name: /Reasignar/ })).toHaveCount(0)
    await expect(page.locator('th', { hasText: 'La pidió' })).toHaveCount(0)

    await page.getByRole('tab', { name: 'Listas y rechazadas' }).click()
    const motor = fila(page, 'Motor semiarmado')
    await expect(motor.getByText('Rechazada')).toBeVisible()
    await expect(motor.getByText('No está en el vehículo: «Ya lo habían sacado»')).toBeVisible()
    await expect(motor.getByText('Corrige el stock · espera aprobación')).toBeVisible()
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
  },
)

test(
  'supervisión ve las de todos, filtra las demoradas y reasigna la que está trabada',
  { tag: ['@H-SUP-14'] },
  async ({ page }) => {
    const permisos = ['ordenes.ver_todas', 'ordenes.reasignar']
    const mandados = await abrir(page, SUPERVISORA, permisos)
    await expect(page.getByText('Todas las órdenes, con hace cuánto está cada una.')).toBeVisible()
    await expect(fila(page, 'Capot').getByText('Vendedora Prueba')).toBeVisible()
    await page.getByRole('tab', { name: 'Demoradas' }).click()
    await expect(fila(page, 'Capot')).toHaveCount(0)
    const demorada = fila(page, 'Paragolpes trasero')
    await expect(demorada.getByText('Demorada')).toBeVisible()

    const reasignar = demorada.getByRole('button', { name: 'Reasignar Paragolpes trasero' })
    expect((await reasignar.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await reasignar.click()
    const ventana = page.getByRole('dialog', { name: 'Reasignar la orden' })
    await expect(ventana.getByText(/RP 99001 · Paragolpes trasero/)).toBeVisible()
    await ventana.getByLabel('A quién se la pasás').selectOption('e2e-usuario-desarmador')
    const guardar = ventana.getByRole('button', { name: 'Guardar' })
    expect((await guardar.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await guardar.click()

    await expect(page.getByText('Orden reasignada. Le avisamos a quien la recibe.')).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
    expect(mandados).toEqual([
      {
        clave: 'POST /ordenes/orden-2/reasignar',
        body: { persona_uuid: 'e2e-usuario-desarmador' },
      },
    ])
  },
)

test(
  'el tablero no es para quien solo trabaja las órdenes',
  { tag: ['@H-VEN-10'] },
  async ({ page }) => {
    await abrir(page, DESARMADOR, ['ordenes.trabajar', 'ordenes.rechazar'])
    await expect(
      page.getByRole('heading', { name: 'No tenés permiso para ver esto' }),
    ).toBeVisible()
  },
)
