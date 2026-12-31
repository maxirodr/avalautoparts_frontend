import { expect, test } from '@playwright/test'
import { simularApi } from './support/mockApi'
import { perfilCon } from './support/ordenesDatos'
import { lista } from './support/respuestas'

const SUPERVISORA = { uuid: 'e2e-usuario-supervision', nombre: 'Supervisión Prueba' }

const vehiculo = (rp: number, porcentaje: number, puestas: number) => ({
  vehiculo: {
    caso_uuid: `caso-${rp}`,
    rp,
    marca: 'Volkswagen',
    modelo: 'Amarok',
    anio: 2016,
    ubicacion: 'Predio Ruta',
    donde_esta: 'Zona A · Sector 3',
  },
  piezas: {
    total: 40,
    puestas,
    desarmadas: 40 - puestas,
    en_deposito: 20,
    entregadas: 10,
    dadas_de_baja: 2,
  },
  porcentaje_desarmado: porcentaje,
  ordenes_abiertas: 1,
})

test(
  'quien supervisa mira la lista de los más desarmados, del más al menos, sin nada para tocar',
  { tag: ['@E2-ORD-12', '@H-SUP-17'] },
  async ({ page }) => {
    const sesion = perfilCon(SUPERVISORA, ['casos.logistica'])
    await simularApi(page, {
      sesion,
      alEntrar: sesion,
      extra: {
        'GET /ordenes/mas-desarmados': lista([vehiculo(99001, 85, 6), vehiculo(99002, 60, 16)]),
      },
    })
    await page.goto('./')
    await page.getByRole('link', { name: 'Los más desarmados' }).click()
    const filas = page.getByRole('table', { name: 'Los más desarmados' }).getByRole('row')
    await expect(filas).toHaveCount(3)
    await expect(filas.nth(1)).toContainText('RP 99001')
    await expect(filas.nth(1)).toContainText('85 %')
    await expect(filas.nth(1)).toContainText('6 de 40')
    await expect(filas.nth(1)).toContainText('Zona A · Sector 3')
    await expect(filas.nth(2)).toContainText('RP 99002')
    await expect(page.getByRole('main').getByRole('button')).toHaveCount(0)
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
  },
)

test(
  'sin el permiso, la lista de los más desarmados no está en el menú ni se abre',
  { tag: ['@H-SUP-17'] },
  async ({ page }) => {
    const sesion = perfilCon(SUPERVISORA, ['ordenes.ver_propias'])
    await simularApi(page, { sesion, alEntrar: sesion })
    await page.goto('./ordenes/mas-desarmados')
    await expect(
      page.getByRole('heading', { name: 'No tenés permiso para ver esto' }),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'Los más desarmados' })).toHaveCount(0)
  },
)
