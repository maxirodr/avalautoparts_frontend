import { expect, test, type Page } from '@playwright/test'
import { simularApi } from './support/mockApi'
import { DESARMADOR, orden, perfilCon, VENDEDORA } from './support/ordenesDatos'
import { ordenesSimuladas } from './support/ordenesSimuladas'

type Mundo = Parameters<typeof ordenesSimuladas>[1]
const HISTORIAS = ['@E2-STK-06', '@E2-STK-05']
const DONDE = 'En la cabina · Parque Industrial · D-2'

async function abrir(page: Page, quien: typeof VENDEDORA, permisos: string[], mundo: Mundo) {
  const sesion = perfilCon(quien, permisos)
  await simularApi(page, { sesion, alEntrar: sesion, extra: ordenesSimuladas([], mundo) })
}
const enLaCabina = () => [orden('orden-1', 'capot', { parte: 'cabina' })]

test(
  'el pedido dice en qué parte del vehículo partido está la pieza y dónde está esa parte',
  { tag: HISTORIAS },
  async ({ page }) => {
    await abrir(page, VENDEDORA, ['stock.consultar', 'ordenes.crear', 'ordenes.ver_propias'], {
      puede: { consultar: false, pedir: true },
      capotEnLaCabina: true,
    })
    await page.goto('./ordenes/pedido?caso=caso-1&pieza=pieza-1')
    const sobre = page.getByRole('group', { name: 'Sobre esta pieza' })
    await expect(sobre.getByText('En la cabina · Centro · Al fondo')).toBeVisible()
    await expect(
      page.getByLabel('Pieza que se pide').getByRole('option', { name: /· En la cabina$/ }),
    ).toHaveCount(1)
  },
)

test(
  'si el vehículo ya está marcado para compactar, el pedido muestra el motivo y no sale',
  { tag: HISTORIAS },
  async ({ page }) => {
    await abrir(page, VENDEDORA, ['stock.consultar', 'ordenes.crear', 'ordenes.ver_propias'], {
      puede: { consultar: false, pedir: true },
      paraCompactar: true,
    })
    await page.goto('./ordenes/pedido?caso=caso-1&pieza=pieza-1')
    await page.getByRole('button', { name: 'Enviar la orden al predio' }).click()
    await expect(
      page.getByText(
        'Ese vehículo ya está marcado listo para compactar: salió de la lista de los que se desarman.',
      ),
    ).toBeVisible()
    await expect(page.getByRole('region', { name: 'Pedido cargado' })).toHaveCount(0)
  },
)

test(
  'el tablero y la orden sola muestran la parte que tiene la pieza',
  { tag: HISTORIAS },
  async ({ page }) => {
    await abrir(page, VENDEDORA, ['ordenes.ver_propias'], { ordenes: enLaCabina() })
    await page.goto('./ordenes')
    await expect(page.getByRole('row', { name: /RP 99001/ }).getByText(DONDE)).toBeVisible()
    await page.goto('./ordenes/ver/orden-1')
    await expect(page.getByText(`Dónde está: ${DONDE}`)).toBeVisible()
  },
)

test(
  '«Mi trabajo de hoy» manda a quien desarma a la parte que tiene la pieza',
  { tag: HISTORIAS },
  async ({ page }) => {
    await abrir(page, DESARMADOR, ['ordenes.trabajar'], { ordenes: enLaCabina() })
    await page.goto('./ordenes/trabajo')
    await expect(page.getByRole('listitem', { name: /RP 99001/ }).getByText(DONDE)).toBeVisible()
  },
)
