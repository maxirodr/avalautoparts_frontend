import { expect, test, type Page, type Route } from '@playwright/test'
import { responder, simularApi } from './support/mockApi'
import { orden, perfilCon } from './support/ordenesDatos'
import { ordenesSimuladas } from './support/ordenesSimuladas'
import { lista } from './support/respuestas'

const GRUISTA = { uuid: 'e2e-usuario-grua', nombre: 'Gruista Prueba' }
const UUID = '22222222-2222-4222-8222-222222222222'

const PEDIDO = {
  uuid: UUID,
  estado: 'pendiente',
  estado_etiqueta: 'Sin tomar',
  abierto: true,
  vehiculo: {
    caso_uuid: 'caso-1',
    rp: 99001,
    marca: 'Volkswagen',
    modelo: 'Amarok',
    anio: 2016,
    donde_esta: 'Zona A · Sector 3',
  },
  parte: null,
  mandado_a_desarmar: false,
  origen: 'Predio Ruta',
  destino: {
    area: 'exterior',
    area_etiqueta: 'Desarme exterior',
    ubicaciones: [{ uuid: 'ubi-1', nombre: 'Parque Industrial' }],
    llego_a: null,
  },
  ordenes_esperando: 2,
  cliente_esperando: true,
  responsable: null,
  pedido_at: new Date(Date.now() - 20 * 60_000).toISOString(),
  tomado_at: null,
  cerrado_at: null,
  es_mio: false,
  se_puede_tomar: true,
}

/** Los pedidos a las grúas del servidor: el que se toma queda con responsable. */
async function abrir(page: Page, permisos: string[], extra = {}) {
  const tomados: string[] = []
  let pedido: Record<string, unknown> = PEDIDO
  const sesion = perfilCon(GRUISTA, permisos)
  await simularApi(page, {
    sesion,
    alEntrar: sesion,
    extra: {
      'GET /ordenes/movimientos': (route: Route) => {
        const cerrados = new URL(route.request().url()).searchParams.get('estado') === 'cerrados'
        return lista(cerrados ? [] : [pedido])(route)
      },
      'POST /ordenes/movimientos/:uuid/tomar': (route: Route) => {
        tomados.push(new URL(route.request().url()).pathname)
        pedido = {
          ...PEDIDO,
          estado: 'tomado',
          estado_etiqueta: 'Tomado',
          responsable: GRUISTA,
          tomado_at: new Date().toISOString(),
          es_mio: true,
          se_puede_tomar: false,
        }
        return responder(route, 200, {
          data: pedido,
          message:
            'El pedido es tuyo. Cuando dejes el vehículo en su lugar, las órdenes salen solas.',
        })
      },
      ...extra,
    },
  })
  return tomados
}

test(
  'quien mueve los vehículos ve el pedido a las grúas con su estado y con «Lo tomo» queda a su nombre',
  { tag: ['@E2-ORD-07', '@H-LOG-12'] },
  async ({ page }) => {
    const tomados = await abrir(page, ['ordenes.mover_vehiculo'])
    await page.goto('./')
    await page.getByRole('link', { name: 'Pedidos a las grúas' }).click()
    const pedido = page.getByRole('listitem', { name: 'RP 99001' })
    await expect(pedido.getByText('Sin tomar')).toBeVisible()
    await expect(pedido.getByText('Cliente esperando')).toBeVisible()
    await expect(pedido.getByText('Predio Ruta')).toBeVisible()
    await expect(pedido.getByText('Desarme exterior · Parque Industrial')).toBeVisible()
    await expect(pedido.getByText('Nadie todavía')).toBeVisible()
    await expect(pedido.getByText(/2 órdenes lo esperan/)).toBeVisible()
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)

    const loTomo = pedido.getByRole('button', { name: 'Lo tomo: RP 99001' })
    expect((await loTomo.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await loTomo.click()
    await expect(page.getByText(/El pedido es tuyo\. Cuando dejes el vehículo/)).toBeVisible()
    await expect(pedido.getByText('Tomado', { exact: true })).toBeVisible()
    await expect(pedido.getByText('Gruista Prueba (vos)')).toBeVisible()
    await expect(pedido.getByRole('button')).toHaveCount(0)
    expect(tomados).toEqual([`/api/v1/ordenes/movimientos/${UUID}/tomar`])

    await page.getByRole('tab', { name: 'Cerrados' }).click()
    await expect(page.getByText('Todavía no se cerró ninguno')).toBeVisible()
  },
)

test(
  'la orden que espera el auto muestra su pedido a las grúas y lleva a la lista, donde quien solo mira no lo toma',
  { tag: ['@E2-ORD-07', '@H-LOG-12', '@H-VEN-10'] },
  async ({ page }) => {
    const esperando = orden('orden-9', 'capot', {
      estado: 'esperando_auto',
      movimiento: {
        uuid: UUID,
        estado: 'pendiente',
        estado_etiqueta: 'Sin tomar',
        responsable: null,
        pedido_at: PEDIDO.pedido_at,
        tomado_at: null,
      },
    })
    await abrir(page, ['ordenes.ver_todas'], ordenesSimuladas([], { ordenes: [esperando] }))
    await page.goto('./ordenes/ver/orden-9')
    const aviso = page.getByRole('region', { name: 'Pedido a las grúas' })
    await expect(aviso.getByText('Pedido a las grúas: Sin tomar')).toBeVisible()
    await expect(aviso.getByText(/todavía nadie se hizo cargo/)).toBeVisible()
    await aviso.getByRole('link', { name: 'Ver los pedidos a las grúas' }).click()
    await expect(page.getByRole('listitem', { name: 'RP 99001' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Lo tomo/ })).toHaveCount(0)
  },
)

test(
  'quien no mueve vehículos ni mira todas las órdenes no ve los pedidos a las grúas',
  { tag: ['@H-LOG-12'] },
  async ({ page }) => {
    await abrir(page, ['ordenes.ver_propias'])
    await page.goto('./ordenes/movimientos')
    await expect(
      page.getByRole('heading', { name: 'No tenés permiso para ver esto' }),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'Pedidos a las grúas' })).toHaveCount(0)
  },
)
