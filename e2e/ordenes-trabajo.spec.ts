import { expect, test, type Page } from '@playwright/test'
import { fotoDePrueba } from './support/foto'
import { simularApi } from './support/mockApi'
import { DESARMADOR, orden, perfilCon, type OrdenSimulada } from './support/ordenesDatos'
import { ordenesSimuladas } from './support/ordenesSimuladas'

type Mandados = { clave: string; body: unknown }[]

const DEL_PREDIO = ['ordenes.trabajar', 'ordenes.rechazar']

const delDia = (): OrdenSimulada[] => [
  orden('orden-1', 'capot', {
    cliente_esperando: true,
    dirigida_a: DESARMADOR,
    nota: 'La quiere con las bisagras',
    cliente_nombre: 'Cliente Inventado',
  }),
  orden('orden-2', 'paragolpes', { demorada: true }),
]

async function abrir(page: Page, ordenes: OrdenSimulada[], permisos = DEL_PREDIO) {
  const mandados: Mandados = []
  const sesion = perfilCon(DESARMADOR, permisos)
  await simularApi(page, {
    sesion,
    alEntrar: sesion,
    extra: ordenesSimuladas(mandados, { ordenes }),
  })
  await page.goto('./ordenes/trabajo')
  return mandados
}

const numero = (page: Page, nombre: string) =>
  page.getByLabel('Resumen del día').locator('div', { hasText: nombre }).getByRole('definition')

test(
  'quien desarma ve en el celular cada orden con RP, lugar, prioridad y condición de entrega, la toma y la marca lista',
  { tag: ['@H-PRE-11', '@H-PRE-12', '@H-PRE-13', '@H-PRE-15', '@H-PRE-17', '@H-BUS-04'] },
  async ({ page }) => {
    const mandados = await abrir(page, delDia())
    await expect(page.getByRole('heading', { name: 'Mi trabajo de hoy' })).toBeVisible()
    await expect(numero(page, 'Órdenes pendientes')).toHaveText('2')
    await expect(numero(page, 'Con cliente esperando')).toHaveText('1')
    await expect(numero(page, 'Terminadas hoy')).toHaveText('0')

    const capot = page.getByRole('listitem', { name: 'RP 99001 Capot' })
    await expect(capot.getByText('Cliente esperando')).toBeVisible()
    await expect(capot.getByText('Te la pidieron a vos')).toBeVisible()
    await expect(capot.getByText('Parque Industrial · D-2')).toBeVisible()
    await expect(capot.getByText('Volkswagen Amarok 2016')).toBeVisible()
    await expect(capot.getByText('Se entrega: SIN LA TRABA')).toBeVisible()
    await expect(capot.getByText('«La quiere con las bisagras»')).toBeVisible()
    await expect(
      capot.getByText(
        /Pidió Vendedora Prueba · para Cliente Inventado · la retira en Centro · hace 40 min/,
      ),
    ).toBeVisible()
    await expect(
      page.getByRole('listitem', { name: 'RP 99001 Paragolpes trasero' }).getByText('Demorada'),
    ).toBeVisible()

    for (const nombre of ['La hago', 'Rechazar']) {
      const boton = capot.getByRole('button', { name: nombre })
      expect((await boton.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    }
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
    await capot.getByRole('button', { name: 'La hago' }).click()
    await expect(page.getByText('La orden es tuya.')).toBeVisible()
    const haciendo = page.getByRole('region', { name: 'Las que estoy haciendo' })
    const lista = haciendo.getByRole('button', { name: 'Lista' })
    expect((await lista.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await lista.click()

    await expect(page.getByText('Listo. Le avisamos al vendedor.')).toBeVisible()
    await expect(haciendo).toHaveCount(0)
    await expect(numero(page, 'Órdenes pendientes')).toHaveText('1')
    await expect(numero(page, 'Terminadas hoy')).toHaveText('1')
    expect(mandados.map(({ clave }) => clave)).toEqual([
      'POST /ordenes/orden-1/tomar',
      'POST /ordenes/orden-1/lista',
    ])
  },
)

test(
  'el rechazo pide el motivo, el comentario si es «otro», y avisa qué pasa con el stock',
  { tag: ['@H-PRE-14', '@H-PRE-16', '@H-BUS-09', '@H-SUP-10'] },
  async ({ page }) => {
    const mandados = await abrir(page, delDia())
    const capot = page.getByRole('listitem', { name: 'RP 99001 Capot' })
    await capot.getByRole('button', { name: 'Rechazar' }).click()
    const ventana = page.getByRole('dialog', { name: 'Rechazar la orden' })
    await expect(ventana.getByText(/RP 99001 · Capot · Parque Industrial · D-2/)).toBeVisible()
    const rechazar = ventana.getByRole('button', { name: 'Rechazar la orden' })
    expect((await rechazar.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await rechazar.click()
    await expect(ventana.getByText('Elegí el motivo del rechazo.')).toBeVisible()
    await ventana.getByLabel('Otro motivo').check()
    await rechazar.click()
    await expect(ventana.getByText('Contá el motivo del rechazo.')).toBeVisible()

    await ventana.getByLabel('No está en el vehículo').check()
    await ventana.getByLabel('Agregar una foto').setInputFiles(fotoDePrueba)
    await expect(ventana.getByText('Va con la foto foto.png.')).toBeVisible()
    await expect(ventana.getByText(/esa corrección la aprueba un superior/)).toBeVisible()
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
    await rechazar.click()

    await expect(
      page.getByText(
        'Orden rechazada. Le avisamos al vendedor. Corrige el stock · espera aprobación',
      ),
    ).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('listitem', { name: 'RP 99001 Capot' })).toHaveCount(0)

    // «No era la pieza pedida» no toca el stock: el aviso no habla de corrección.
    const paragolpes = page.getByRole('listitem', { name: 'RP 99001 Paragolpes trasero' })
    await paragolpes.getByRole('button', { name: 'Rechazar' }).click()
    await page.getByRole('dialog').getByLabel('No era la pieza pedida').check()
    await page.getByRole('dialog').getByLabel('Comentario').fill('Pidieron el delantero')
    await page.getByRole('dialog').getByRole('button', { name: 'Rechazar la orden' }).click()
    await expect(
      page.getByText('Orden rechazada. Le avisamos al vendedor.', { exact: true }),
    ).toBeVisible()
    await expect(page.getByText('No tenés nada pendiente')).toBeVisible()
    expect(mandados).toEqual([
      { clave: 'POST /ordenes/orden-1/rechazar', body: { motivo: 'no_esta', conFoto: true } },
      {
        clave: 'POST /ordenes/orden-2/rechazar',
        body: { motivo: 'no_era', comentario: 'Pidieron el delantero', conFoto: false },
      },
    ])
  },
)

test(
  'cada uno ve los botones de lo que puede hacer, y sin permiso la pantalla no se abre',
  { tag: ['@H-BUS-01', '@H-PRE-11'] },
  async ({ page }) => {
    await abrir(page, delDia(), ['ordenes.responder_consulta'])
    await expect(page.getByRole('listitem', { name: 'RP 99001 Capot' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'La hago' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Rechazar' })).toHaveCount(0)
  },
)

test('sin permiso no se ve el trabajo del día', { tag: ['@H-PRE-11'] }, async ({ page }) => {
  await abrir(page, [], ['stock.consultar'])
  await expect(page.getByRole('heading', { name: 'No tenés permiso para ver esto' })).toBeVisible()
})
