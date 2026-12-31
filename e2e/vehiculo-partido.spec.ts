import { expect, test, type Page } from '@playwright/test'
import { perfilVendedor } from './support/fixtures'
import { simularApi } from './support/mockApi'
import { CASO, partidoSimulado, PUERTA } from './support/partidoSimulado'

type Mandados = { clave: string; body: unknown }[]

async function abrir(page: Page, permisos: string[]) {
  const mandados: Mandados = []
  const perfil = { ...perfilVendedor(), permisos }
  await simularApi(page, { sesion: perfil, alEntrar: perfil, extra: partidoSimulado(mandados) })
  await page.goto(`./stock/vehiculos/${CASO}`)
  return mandados
}

test(
  'el depósito parte el vehículo tildando las piezas de la cabina, ubica cada parte y cambia una pieza de grupo',
  { tag: ['@E2-STK-06', '@H-LOG-07'] },
  async ({ page }) => {
    const mandados = await abrir(page, ['stock.deposito'])
    await expect(page.getByRole('heading', { name: 'RP 99001' })).toBeVisible()
    await expect(page.getByText('Vehículo entero · Zona A · Sector 3')).toBeVisible()
    const sueltas = page.getByRole('region', { name: 'Sueltas' })
    await expect(sueltas.getByRole('listitem')).toHaveCount(3)

    const partir = page.getByRole('button', { name: 'Partir el vehículo' })
    expect((await partir.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await partir.click()
    const ventana = page.getByRole('dialog', { name: 'Partir el vehículo' })
    // Solo las que siguen puestas se reparten.
    await expect(ventana.getByRole('checkbox')).toHaveCount(2)
    await ventana.getByRole('checkbox', { name: 'Puerta delantera izquierda' }).check()
    await ventana.getByRole('button', { name: 'Partir el vehículo' }).click()
    await expect(page.getByText(/quedó partido en chasis y cabina/)).toBeVisible()

    const chasis = page.getByRole('region', { name: 'Chasis' })
    const cabina = page.getByRole('region', { name: 'Cabina' })
    await expect(chasis.getByRole('link', { name: 'Motor semiarmado' })).toBeVisible()
    await expect(cabina.getByRole('link', { name: 'Puerta delantera izquierda' })).toBeVisible()
    await expect(sueltas.getByRole('listitem')).toHaveCount(1)
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)

    // Cada parte tiene su lugar: el chasis a un sector, la cabina al depósito.
    const partes = page.getByRole('list', { name: 'Partes del vehículo' })
    await partes.getByRole('button', { name: 'Ubicar chasis' }).click()
    const ubicar = page.getByRole('dialog', { name: 'Ubicar: Chasis del RP 99001' })
    await ubicar.getByLabel('Dónde queda').selectOption({ label: 'A-3' })
    await ubicar.getByRole('button', { name: 'Guardar' }).click()
    await expect(page.getByText('Chasis: quedó en Predio · A-3.')).toBeVisible()
    await expect(partes.getByRole('listitem', { name: 'Chasis' })).toContainText('Predio · A-3')
    // Lo que tiene puesto se mueve con la parte.
    await expect(chasis.getByText(/Chasis · Predio · A-3/)).toBeVisible()

    await partes.getByRole('button', { name: 'Ubicar cabina' }).click()
    const guardar = page.getByRole('dialog', { name: 'Ubicar: Cabina del RP 99001' })
    await guardar.getByLabel('Dónde queda').selectOption({ label: 'Estante 7' })
    await guardar.getByRole('button', { name: 'Guardar' }).click()
    await expect(page.getByText('Cabina: quedó en Centro · Estante 7.')).toBeVisible()

    await cabina
      .getByRole('button', { name: 'Pasar al chasis: Puerta delantera izquierda' })
      .click()
    await expect(page.getByText('Quedó anotada en el chasis.')).toBeVisible()
    await expect(chasis.getByRole('listitem')).toHaveCount(2)
    await expect(cabina.getByText('No hay piezas en este grupo.')).toBeVisible()

    expect(mandados).toMatchObject([
      { clave: 'POST particion', body: { piezas_de_cabina: [PUERTA] } },
      { clave: 'POST ubicacion', body: { sector: 'sector-a3' } },
      { clave: 'POST ubicacion', body: { estanteria: 'est-1' } },
      { clave: 'PUT grupo', body: { grupo: 'chasis' } },
    ])
  },
)

test(
  'quien solo consulta ve los grupos sin poder partir, y sin permiso de stock no entra',
  { tag: ['@H-LOG-07'] },
  async ({ page }) => {
    await abrir(page, ['stock.consultar'])
    await expect(page.getByRole('region', { name: 'Sueltas' }).getByRole('listitem')).toHaveCount(3)
    await expect(page.getByRole('main').getByRole('button')).toHaveCount(0)

    await abrir(page, ['ventas.crear'])
    await expect(
      page.getByRole('heading', { name: 'No tenés permiso para ver esto' }),
    ).toBeVisible()
  },
)
