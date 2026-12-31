import { expect, test, type Page } from '@playwright/test'
import { simularApi } from './support/mockApi'
import { perfilCon, VENDEDORA } from './support/ordenesDatos'
import { ordenesSimuladas } from './support/ordenesSimuladas'

type Mandados = { clave: string; body: unknown }[]
type Mundo = Parameters<typeof ordenesSimuladas>[1]

const PEDIDO = './ordenes/pedido?caso=caso-1&pieza=pieza-1'
const DEL_VENDEDOR = ['stock.consultar', 'ordenes.crear', 'ordenes.ver_propias']

async function abrir(page: Page, mundo: Mundo = {}, donde = PEDIDO, permisos = DEL_VENDEDOR) {
  const mandados: Mandados = []
  const sesion = perfilCon(VENDEDORA, permisos)
  // Lo que puede cada uno lo contesta el servidor, según sus casilleros.
  const puede = {
    consultar: permisos.includes('ordenes.consultar'),
    pedir: permisos.includes('ordenes.crear'),
  }
  await simularApi(page, {
    sesion,
    alEntrar: sesion,
    extra: ordenesSimuladas(mandados, { puede, ...mundo }),
  })
  await page.goto(donde)
  return mandados
}

const enviarLaOrden = (page: Page) =>
  page.getByRole('button', { name: 'Enviar la orden al predio' })

test(
  'el vendedor pide el desarme con nota, a una persona y con «cliente esperando» dentro de su límite',
  { tag: ['@H-VEN-07', '@H-VEN-09', '@H-VEN-24'] },
  async ({ page }) => {
    const mandados = await abrir(page, { usadas: 1 })
    const vehiculo = page.getByRole('region', { name: 'Vehículo' })
    await expect(vehiculo.getByText('RP 99001')).toBeVisible()
    await expect(vehiculo.getByText('Dónde está: Parque Industrial · D-2')).toBeVisible()
    const sobreLaPieza = page.getByRole('group', { name: 'Sobre esta pieza' })
    await expect(sobreLaPieza.getByText('Desarme de exterior')).toBeVisible()
    await expect(sobreLaPieza.getByText('SIN LA TRABA')).toBeVisible()
    await expect(page.getByLabel('Sucursal donde la retira')).toHaveValue('suc-centro')
    // Sin permiso de consultar, el botón de la consulta no está.
    await expect(page.getByRole('button', { name: 'Consultar al buscador' })).toHaveCount(0)

    await page.getByLabel('Cliente que la espera (opcional)').fill('Cliente Inventado')
    await page.getByLabel('Nota para el desarmador (opcional)').fill('La quiere con las bisagras')
    await page
      .getByLabel('Dirigirla a una persona (opcional)')
      .selectOption('e2e-usuario-desarmador')
    await expect(page.getByLabel('Marcas usadas')).toHaveText('1 de 3 marcas usadas')
    await expect(
      page.getByText(/Pasar el límite pide la autorización de un superior/),
    ).toBeVisible()
    await page.getByLabel('Cliente esperando').check()
    expect((await enviarLaOrden(page).boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
    await enviarLaOrden(page).click()

    const hecho = page.getByRole('region', { name: 'Pedido cargado' })
    await expect(hecho.getByText('Pedido enviado al predio.')).toBeVisible()
    await expect(hecho.getByText('Cliente esperando')).toBeVisible()
    await expect(hecho.getByText('Desarme de exterior · para Desarmador Prueba')).toBeVisible()
    await expect(hecho.getByText(/autorización/)).toHaveCount(0)
    expect(mandados).toEqual([
      {
        clave: 'POST /ordenes',
        body: {
          pieza_uuid: 'pieza-1',
          cliente_esperando: true,
          nota: 'La quiere con las bisagras',
          cliente_nombre: 'Cliente Inventado',
          sucursal_retiro_uuid: 'suc-centro',
          dirigida_a_uuid: 'e2e-usuario-desarmador',
          consulta_uuid: null,
          motivo_excepcion: null,
          seguir_igual: false,
        },
      },
    ])
    await hecho.getByRole('link', { name: 'Ver mis órdenes' }).click()
    await expect(page.getByRole('heading', { name: 'Órdenes de desarme' })).toBeVisible()
    await expect(page.locator('tr', { hasText: 'Capot' }).getByText('Pedida')).toBeVisible()
  },
)

test(
  'pasado el límite de «cliente esperando» la orden sale como normal y se avisa que espera autorización',
  { tag: ['@H-VEN-24', '@H-SUP-07'] },
  async ({ page }) => {
    const mandados = await abrir(page, { usadas: 3 })
    await expect(page.getByLabel('Marcas usadas')).toHaveText('3 de 3 marcas usadas')
    await page.getByLabel('Cliente esperando').check()
    await page.getByLabel('Motivo para quien autoriza (opcional)').fill('Viene de otra ciudad')
    await enviarLaOrden(page).click()

    const hecho = page.getByRole('region', { name: 'Pedido cargado' })
    await expect(
      hecho.getByText(/Pasaste tu límite de «cliente esperando»: sale como normal/),
    ).toBeVisible()
    // Lo que espera lo dice el servidor, con el pedido de autorización para abrirlo.
    await expect(hecho.getByText('Pasar el límite de «cliente esperando»')).toBeVisible()
    await expect(
      hecho.getByRole('link', { name: 'Ver el pedido de autorización' }),
    ).toHaveAttribute('href', /\/autorizaciones\/autorizacion-prioridad$/)
    await expect(hecho.getByText('Cliente esperando', { exact: true })).toHaveCount(0)
    expect(mandados.map(({ body }) => body)).toMatchObject([
      { cliente_esperando: true, motivo_excepcion: 'Viene de otra ciudad' },
    ])
  },
)

test(
  'la pieza con el trámite sin finalizar se pide igual y queda esperando la autorización',
  { tag: ['@H-VEN-25', '@H-SUP-08'] },
  async ({ page }) => {
    const mandados = await abrir(page)
    await page.getByLabel('Pieza que se pide').selectOption('pieza-motor')
    const sobreLaPieza = page.getByRole('group', { name: 'Sobre esta pieza' })
    await expect(sobreLaPieza.getByText('Desarme de interior')).toBeVisible()
    await expect(sobreLaPieza.getByText('SIN DESPIEZAR')).toBeVisible()
    await expect(
      sobreLaPieza.getByText(/El trámite de esta pieza no está finalizado/),
    ).toBeVisible()
    await page.getByLabel('Motivo para quien autoriza (opcional)').fill('El cliente ya la señó')
    await enviarLaOrden(page).click()

    const hecho = page.getByRole('region', { name: 'Pedido cargado' })
    await expect(
      hecho.getByText(
        'Pedido cargado. Espera la autorización del supervisor porque el trámite no está finalizado.',
      ),
    ).toBeVisible()
    await expect(hecho.getByText('Esperando autorización')).toBeVisible()
    await expect(hecho.getByText('Desarmar con el trámite sin finalizar')).toBeVisible()
    // La orden sola muestra lo que espera y lleva a su pedido de autorización.
    await hecho.getByRole('link', { name: 'Ver esta orden' }).click()
    await expect(page.getByRole('heading', { name: 'Motor semiarmado' })).toBeVisible()
    await expect(
      page
        .getByRole('region', { name: 'Autorizaciones que espera' })
        .getByRole('link', { name: 'Ver el pedido de autorización' }),
    ).toHaveAttribute('href', /\/autorizaciones\/autorizacion-tramite$/)
    expect(mandados.map(({ body }) => body)).toMatchObject([
      { pieza_uuid: 'pieza-motor', motivo_excepcion: 'El cliente ya la señó' },
    ])
  },
)

test(
  'si el vehículo no se puede desarmar, se dice el motivo del servidor y el pedido no sale',
  { tag: ['@H-VEN-07'] },
  async ({ page }) => {
    const bloqueo = 'El vehículo tiene una restricción judicial: no se puede desarmar.'
    const mandados = await abrir(page, { bloqueo })
    await expect(page.getByText(bloqueo)).toBeVisible()
    await expect(enviarLaOrden(page)).toBeDisabled()
    expect(mandados).toEqual([])
  },
)

test(
  'el pedido sale de una pieza: sin ella se manda a buscarla, y sin permiso no se entra',
  { tag: ['@H-VEN-07'] },
  async ({ page }) => {
    await abrir(page, {}, './ordenes/pedido')
    await expect(page.getByText('Elegí primero la pieza')).toBeVisible()
    await page.getByRole('link', { name: 'Ir a la consulta de stock' }).click()
    await expect(page).toHaveURL(/\/stock$/)
  },
)

test('quien no pide órdenes no entra al pedido', { tag: ['@H-VEN-07'] }, async ({ page }) => {
  await abrir(page, {}, PEDIDO, ['stock.consultar'])
  await expect(page.getByRole('heading', { name: 'No tenés permiso para ver esto' })).toBeVisible()
  await page.goto('./stock/piezas/pieza-1')
  await expect(page.getByRole('heading', { name: 'Capot' })).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Consultar al buscador o pedir el desarme' }),
  ).toHaveCount(0)
})
