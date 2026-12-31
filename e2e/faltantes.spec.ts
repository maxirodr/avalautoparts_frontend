import { expect, test, type Page } from '@playwright/test'
import { faltantesSimulados } from './support/faltantesSimulados'
import { perfilDeposito } from './support/fixtures'
import { fotoDePrueba } from './support/foto'
import { simularApi } from './support/mockApi'

type Mandados = { clave: string; body: unknown }[]

async function abrir(page: Page, permisos: string[], donde: string) {
  const mandados: Mandados = []
  const sesion = { ...perfilDeposito(), permisos }
  await simularApi(page, { sesion, alEntrar: sesion, extra: faltantesSimulados(mandados) })
  await page.goto(donde)
  return mandados
}

const CREMALLERA = 'Cremallera de dirección'
const SIN_PERMISO = 'No tenés permiso para ver esto'

test(
  'supervisión ve cada diferencia con su motivo y quién la cargó, y la resuelve corrigiendo la ubicación',
  { tag: ['@H-SUP-19', '@H-SUP-10'] },
  async ({ page }) => {
    const mandados = await abrir(page, ['stock.resolver_faltante'], './stock/faltantes')
    await expect(page.getByRole('heading', { name: 'Control de faltantes' })).toBeVisible()
    const resumen = page.getByLabel('Resumen del control')
    await expect(resumen.getByText('en los últimos 30 días')).toBeVisible()
    await expect(resumen.getByRole('definition').first()).toContainText('2')

    const cremallera = page.getByRole('listitem', { name: CREMALLERA })
    await expect(cremallera.getByText('«No está en ese estante»')).toBeVisible()
    await expect(
      cremallera.getByText(/Buscadora Prueba · .* · La buscaron y no estaba/),
    ).toBeVisible()
    await expect(cremallera.getByRole('link', { name: 'Ver la foto' })).toBeVisible()
    // Solo el que nace del rechazo de una orden espera la aprobación: acá no se resuelve.
    const espejo = page.getByRole('listitem', { name: 'Espejo exterior izquierdo' })
    await expect(espejo.getByText('Esperando aprobación')).toBeVisible()
    await expect(espejo.getByRole('button', { name: 'Resolver' })).toHaveCount(0)
    await expect(
      espejo.getByRole('link', { name: 'Aprobar el ajuste o rechazarlo' }),
    ).toHaveAttribute('href', /\/autorizaciones\/autorizacion-1$/)

    const resolver = cremallera.getByRole('button', { name: 'Resolver' })
    expect((await resolver.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await resolver.click()
    const ventana = page.getByRole('dialog', { name: 'Resolver la diferencia' })
    await ventana.getByLabel('Qué se hizo').selectOption('ubicacion_corregida')
    await ventana.getByRole('button', { name: 'Guardar' }).click()
    await expect(ventana.getByText('Elegí la estantería donde está la pieza.')).toBeVisible()
    await ventana.getByLabel('Dónde está la pieza').selectOption('est-2')
    await ventana.getByLabel('Nota (opcional)').fill('Estaba en el estante de al lado')
    await ventana.getByRole('button', { name: 'Guardar' }).click()

    await expect(page.getByText('Ubicación corregida.')).toBeVisible()
    await expect(page.getByRole('listitem', { name: CREMALLERA })).toHaveCount(0)
    await page.getByRole('tab', { name: 'Resueltos' }).click()
    const resuelta = page.getByRole('listitem', { name: CREMALLERA })
    await expect(resuelta.getByText('Ubicación corregida')).toBeVisible()
    await expect(resuelta.getByText(/Supervisión Prueba · .* · Estaba en el estante/)).toBeVisible()
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
    expect(mandados).toEqual([
      {
        clave: 'POST /stock/faltantes/faltante-1/resolucion',
        body: {
          resolucion: 'ubicacion_corregida',
          estanteria: 'est-2',
          nota: 'Estaba en el estante de al lado',
        },
      },
    ])
  },
)

test(
  'la pieza que no aparece se da de baja del stock sin pedir estantería',
  { tag: ['@H-SUP-19'] },
  async ({ page }) => {
    const mandados = await abrir(page, ['stock.resolver_faltante'], './stock/faltantes')
    await page.getByRole('button', { name: 'Resolver' }).click()
    const ventana = page.getByRole('dialog')
    await ventana.getByLabel('Qué se hizo').selectOption('baja')
    await expect(ventana.getByLabel('Dónde está la pieza')).toHaveCount(0)
    await ventana.getByRole('button', { name: 'Guardar' }).click()
    await expect(page.getByText('Baja del stock aplicada.')).toBeVisible()
    expect(mandados.map(({ body }) => body)).toEqual([
      { resolucion: 'baja', estanteria: null, nota: null },
    ])
  },
)

test(
  'quien busca una pieza y no la encuentra registra el faltante desde su ficha, con motivo y foto',
  { tag: ['@H-BUS-06', '@H-LOG-10'] },
  async ({ page }) => {
    const permisos = ['stock.consultar', 'stock.registrar_faltante']
    const mandados = await abrir(page, permisos, './stock/piezas/pieza-1')
    const boton = page.getByRole('button', { name: 'Registrar un faltante' })
    expect((await boton.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await boton.click()
    const ventana = page.getByRole('dialog', { name: 'Registrar un faltante' })
    const registrar = ventana.getByRole('button', { name: 'Registrar el faltante' })
    expect((await registrar.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await registrar.click()
    await expect(ventana.getByText('Contá qué pasó: dónde la buscaste y no estaba.')).toBeVisible()
    await ventana.getByLabel('Qué pasó').fill('La busqué en el estante 7 y no está')
    await ventana.getByLabel('Sacar una foto (opcional)').setInputFiles(fotoDePrueba)
    await expect(ventana.getByText('Va con la foto foto.png.')).toBeVisible()
    await registrar.click()

    await expect(page.getByText('Quedó registrado en el control de faltantes.')).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
    expect(mandados).toEqual([
      {
        clave: 'POST /stock/faltantes',
        body: { motivo: 'La busqué en el estante 7 y no está', pieza: 'pieza-1', conFoto: true },
      },
    ])
    // Registrarlo no le abre el control: eso es de quien lo resuelve.
    await page.goto('./stock/faltantes')
    await expect(page.getByRole('heading', { name: SIN_PERMISO })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Faltantes', exact: true })).toHaveCount(0)
  },
)

test(
  'quien solo mira ve el control sin resolver nada; quien solo consulta el stock no registra faltantes',
  { tag: ['@H-SUP-19', '@H-BUS-06'] },
  async ({ page }) => {
    await abrir(page, ['stock.consultar_todo'], './stock/faltantes')
    await expect(page.getByRole('listitem', { name: CREMALLERA })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Resolver' })).toHaveCount(0)

    await page.unrouteAll()
    await abrir(page, ['stock.consultar'], './stock/piezas/pieza-1')
    await expect(page.getByRole('region', { name: 'Datos de la pieza' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Registrar un faltante' })).toHaveCount(0)
  },
)
