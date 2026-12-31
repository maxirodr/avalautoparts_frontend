import { expect, test, type Page } from '@playwright/test'
import { LIMPIO } from './support/compactacionDatos'
import { compactacionSimulada } from './support/compactacionSimulada'
import { perfilVendedor } from './support/fixtures'
import { simularApi } from './support/mockApi'
import { dato } from './support/respuestas'

type Mandados = { clave: string; body: unknown }[]

const HISTORIAS = [
  '@E2-STK-05',
  '@H-LOG-15',
  '@H-LOG-16',
  '@H-LOG-17',
  '@H-LOG-20',
  '@H-LOG-22',
  '@H-SUP-11',
  '@H-ADM-26',
]
const SI = 'Sí, marcarlo listo para compactar'
const LIBRE = /qued[óo] libre|lugar liberado|se liber[óo]/i

async function entrar(page: Page, permisos: string[], ruta: string, extra = {}) {
  const mandados: Mandados = []
  const perfil = { ...perfilVendedor(), permisos }
  await simularApi(page, {
    sesion: perfil,
    alEntrar: perfil,
    extra: { ...compactacionSimulada(mandados), ...extra },
  })
  await page.goto(ruta)
  return mandados
}

test(
  'desde el patio se compacta directo: «¿está seguro?» y motivo obligatorio',
  { tag: HISTORIAS },
  async ({ page }) => {
    const enElPatio = {
      uuid: LIMPIO,
      rp: 99001,
      tipo_caso: 'ipv',
      dominio: 'ZZ999ZZ',
      marca: 'Volkswagen',
      modelo: 'Amarok',
      version: null,
      anio: 2016,
      numero_chasis: null,
      marca_fisica: 'rp',
      apto: true,
      motivo_no_apto: null,
      en_predio: true,
      ubicacion: 'Zona A · Sector 3',
      recepcion_uuid: null,
      fotos: [],
    }
    const mandados = await entrar(page, ['stock.compactar', 'predio.planificar'], './predio', {
      'GET /predio/ocupacion': dato({
        resumen: {
          tope: 10,
          ocupados: 1,
          libres: 9,
          porcentaje_ocupado: 10,
          recibidos_hoy: 0,
          sin_identificar: 0,
        },
        predios: [],
      }),
      'GET /predio/vehiculos': dato([enElPatio]),
    })
    await page.getByLabel('¿Dónde está?').fill('99001')
    await page.getByRole('button', { name: 'Buscar' }).click()
    const compactar = page.getByRole('button', { name: 'Compactar RP 99001' })
    expect((await compactar.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await compactar.click()

    const ventana = page.getByRole('dialog', { name: '¿Está seguro de compactarlo?' })
    await expect(ventana.getByText(/no tiene vuelta atrás/)).toBeVisible()
    await ventana.getByRole('button', { name: SI }).click()
    await expect(
      ventana.getByText('Decí por qué se compacta: el motivo queda registrado.'),
    ).toBeVisible()
    await ventana.getByLabel('Por qué se compacta').fill('El galpón está cerrado')
    await ventana.getByRole('button', { name: SI }).click()

    await expect(
      page.getByText('Sigue ocupando su lugar (Zona A · Sector 3) hasta que se lo lleven.'),
    ).toBeVisible()
    await expect(page.getByText(LIBRE)).toHaveCount(0)
    expect(mandados).toMatchObject([
      {
        clave: 'POST marcar',
        body: { desde: 'patio', confirmada: true, motivo: 'El galpón está cerrado' },
      },
    ])
  },
)

test(
  'quien solo mueve vehículos ve lo marcado y no los candidatos; sin permiso no se abre',
  { tag: HISTORIAS },
  async ({ page }) => {
    await entrar(page, ['predio.cambiar_ubicacion'], './stock/compactacion')
    await expect(page.getByText('No hay vehículos listos para compactar')).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Candidatos' })).toHaveCount(0)
    await page.goto(`./stock/compactacion/vehiculos/${LIMPIO}`)
    await expect(
      page.getByRole('heading', { name: 'No tenés permiso para ver esto' }),
    ).toBeVisible()
  },
)

test('sin ningún permiso de compactación la pantalla no se abre ni figura en el menú', async ({
  page,
}) => {
  await entrar(page, ['stock.consultar'], './stock/compactacion')
  await expect(page.getByRole('heading', { name: 'No tenés permiso para ver esto' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Compactación' })).toHaveCount(0)
})
