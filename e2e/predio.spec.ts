import { expect, test, type Page } from '@playwright/test'
import { perfilVendedor } from './support/fixtures'
import { responder, simularApi } from './support/mockApi'
import { perfilReceptor, simularPredio, vehiculo } from './support/predioSimulado'

const sector = { uuid: 's-1', numero: 1, nombre: null, es_provisorio: false, tope: 4, activo: true }
const estado = { ocupados: 3, libres: 1, tope: 4 }
const ocupacion = {
  resumen: { ...estado, porcentaje_ocupado: 75, recibidos_hoy: 1, sin_identificar: 0 },
  predios: [
    {
      ...estado,
      uuid: 'predio-1',
      nombre: 'Parque Industrial',
      porcentaje_ocupado: 75,
      zonas: [
        {
          ...estado,
          uuid: 'zona-d',
          letra: 'D',
          nombre: null,
          sectores: [
            { ...estado, uuid: 's-1', etiqueta: 'D-1', es_provisorio: false, lleno: false },
          ],
        },
      ],
    },
  ],
}

async function abrir(page: Page, ruta: string, permisos: string[]) {
  const guardados: { ruta: string; body: unknown }[] = []
  const perfil = { ...perfilVendedor(), permisos }
  const leer = (data: unknown) => (route: Parameters<typeof responder>[0]) =>
    responder(route, 200, { data })
  await simularApi(page, {
    sesion: perfil,
    alEntrar: perfil,
    extra: {
      'GET /predio/ocupacion': leer(ocupacion),
      // Un vehículo entero y otro partido, del que en este sector está solo el chasis.
      'GET /predio/sectores/s-1/vehiculos': leer([
        { ...vehiculo, parte: null },
        { ...vehiculo, uuid: 'caso-2', rp: 99002, parte: 'chasis' },
      ]),
      'GET /predio/ubicaciones': leer([
        {
          uuid: 'predio-1',
          nombre: 'Parque Industrial',
          tipo: 'propia',
          direccion: null,
          activo: true,
          funciones: [],
        },
      ]),
      'GET /predio/ubicaciones/predio-1/zonas': leer([
        { uuid: 'zona-d', letra: 'D', nombre: null, tope: 4, activo: true, sectores: [sector] },
      ]),
      'PUT /predio/sectores/s-1': (route, body) => {
        guardados.push({ ruta: 'sector', body })
        return responder(route, 200, { data: {} })
      },
    },
  })
  await page.goto(ruta)
  return guardados
}

test(
  'quien planifica ve cuánto hay en cada sector y qué vehículos son, con una entrada por parte del partido',
  { tag: ['@E2-STK-06', '@H-LOG-07'] },
  async ({ page }) => {
    await abrir(page, './predio', ['predio.planificar'])
    await expect(page.getByText('75 %', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: /^D-1/ }).click()
    const entradas = page.getByRole('dialog').getByRole('listitem')
    await expect(entradas).toHaveCount(2)
    await expect(entradas.nth(0)).toContainText('RP 99001')
    await expect(entradas.nth(0)).not.toContainText('Chasis')
    await expect(entradas.nth(1)).toContainText('RP 99002')
    await expect(entradas.nth(1)).toContainText('Chasis')
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
  },
)

test('quien organiza el predio cambia el tope de un sector', async ({ page }) => {
  const guardados = await abrir(page, './predio/zonas', ['predio.configurar'])
  await page.getByRole('button', { name: /^D-1/ }).click()
  await page.getByLabel('Tope de vehículos').fill('6')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(guardados[0]?.body).toMatchObject({ numero: 1, tope: 6 })
})

test('lleva un vehículo a otro sector: el completo no se puede elegir', async ({ page }) => {
  const perfil = perfilReceptor()
  const predio = simularPredio(() => perfil)
  await simularApi(page, {
    sesion: perfil,
    alEntrar: perfil,
    extra: {
      ...predio.extra,
      'GET /predio/vehiculos': (route) =>
        responder(route, 200, {
          data: [{ ...vehiculo, en_predio: true, ubicacion: 'Parque Industrial · D-1' }],
        }),
      'POST /predio/vehiculos/caso-1/ubicacion': (route, body) => {
        predio.llegaron.push({ ruta: 'cambio', body })
        return responder(route, 200, { data: {} })
      },
    },
  })
  await page.goto('./cambiar-de-lugar')
  await expect(page.getByRole('button', { name: /D-2/ })).toBeDisabled()
  await page.getByLabel('RP o patente del vehículo').fill('99001')
  await page.getByRole('button', { name: 'Buscar' }).click()
  await expect(page.getByRole('button', { name: /D-1/ })).toBeDisabled()
  await page.getByRole('button', { name: /D-2/ }).click()
  await page.getByRole('button', { name: /^Pasarlo a/ }).click()
  await expect(page.getByText(/^Listo\. Ahora está en/)).toBeVisible()
  expect(predio.llegaron[0]?.body).toMatchObject({ sector_uuid: 'sector-2' })
})

test('sin el permiso, ninguna de estas pantallas se abre por la dirección', async ({ page }) => {
  await abrir(page, './predio', ['ventas.crear'])
  for (const ruta of ['./predio', './predio/zonas', './cambiar-de-lugar']) {
    await page.goto(ruta)
    await expect(
      page.getByRole('heading', { name: 'No tenés permiso para ver esto' }),
    ).toBeVisible()
  }
})
