import { expect, test, type Page } from '@playwright/test'
import { AUTORIZACION, CABINA, CON_PENDIENTES, PARTIDO } from './support/compactacionDatos'
import { compactacionSimulada } from './support/compactacionSimulada'
import { perfilVendedor } from './support/fixtures'
import { simularApi } from './support/mockApi'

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
  'se elige de los candidatos, se mira el detalle y se marca: sigue ocupando su lugar hasta que se registra el retiro',
  { tag: HISTORIAS },
  async ({ page }) => {
    const mandados = await entrar(page, ['stock.compactar'], './stock/compactacion')
    await expect(page.getByRole('heading', { level: 1, name: 'Compactación' })).toBeVisible()
    await expect(
      page
        .getByRole('navigation', { name: 'Principal' })
        .getByRole('link', { name: 'Compactación' }),
    ).toBeAttached()
    const candidato = page.getByRole('listitem', { name: 'RP 99001', exact: true })
    await expect(candidato.getByText('Está en Zona A · Sector 3')).toBeVisible()
    await expect(candidato.getByText('Pedidas')).toBeVisible()
    await expect(candidato.getByText('Faltantes')).toBeVisible()
    // Del vehículo partido, una fila por parte.
    await expect(page.getByRole('listitem', { name: 'Chasis del RP 99003' })).toBeVisible()
    await expect(page.getByRole('listitem', { name: 'Cabina del RP 99003' })).toBeVisible()

    await candidato.getByRole('link', { name: 'Ver el detalle' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'RP 99001' })).toBeVisible()
    await expect(page.getByText('No le queda ninguna pieza puesta.')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Faltantes' })).toContainText('Espejo derecho')
    await expect(page.getByRole('region', { name: 'En el depósito' })).toContainText(
      'Óptica delantera',
    )

    const marcar = page.getByRole('button', { name: /Marcar listo para compactar/ })
    expect((await marcar.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await marcar.click()
    const ventana = page.getByRole('dialog', { name: '¿Está seguro de compactarlo?' })
    await expect(ventana.getByText(/Marcarlo no deja libre su lugar/)).toBeVisible()
    await ventana.getByRole('button', { name: SI }).click()
    await expect(
      page.getByText('Quedó listo para compactar. Sigue ocupando su lugar hasta que se lo lleven.'),
    ).toBeVisible()
    await expect(
      page.getByText('Sigue ocupando su lugar (Zona A · Sector 3) hasta que se lo lleven.'),
    ).toBeVisible()
    // Marcado no es retirado: nada en la pantalla dice que el lugar quedó libre.
    await expect(page.getByText(LIBRE)).toHaveCount(0)
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)

    await page.getByRole('link', { name: 'Volver a la lista' }).click()
    await page.getByRole('tab', { name: 'Listos para compactar' }).click()
    const marcado = page.getByRole('listitem', { name: 'RP 99001', exact: true })
    await expect(marcado.getByText(/Sigue ocupando su lugar/)).toBeVisible()
    await expect(page.getByText(LIBRE)).toHaveCount(0)
    const retirar = marcado.getByRole('button', { name: /Registrar que se lo llevaron/ })
    expect((await retirar.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await retirar.click()
    await page
      .getByRole('dialog', { name: '¿Se llevaron RP 99001?' })
      .getByRole('button', { name: 'Sí, se lo llevaron' })
      .click()
    await expect(
      page.getByText(
        'Quedó registrado que se lo llevaron a compactar: Zona A · Sector 3 quedó libre.',
      ),
    ).toBeVisible()
    await expect(page.getByText('No hay vehículos listos para compactar')).toBeVisible()
    await page.getByRole('tab', { name: 'Ya se los llevaron' }).click()
    await expect(page.getByRole('listitem', { name: 'RP 99001', exact: true })).toBeVisible()

    expect(mandados).toMatchObject([
      { clave: 'POST marcar', body: { desde: 'lista', estructura: null, confirmada: true } },
      { clave: 'POST retiro' },
    ])
  },
)

test(
  'con piezas puestas señadas u órdenes abiertas pide el motivo y queda esperando la autorización de un superior',
  { tag: [...HISTORIAS, '@E2-IDE-01'] },
  async ({ page }) => {
    const mandados = await entrar(
      page,
      ['stock.compactar'],
      `./stock/compactacion/vehiculos/${CON_PENDIENTES}`,
    )
    const puestas = page.getByRole('list', { name: 'Sigue puesto: Vehículo entero' })
    await expect(puestas.getByRole('listitem').filter({ hasText: 'Capot' })).toContainText('Señada')
    await expect(puestas.getByRole('listitem').filter({ hasText: 'Motor' })).toContainText(
      'Con orden abierta',
    )
    await expect(page.getByText('Tiene 1 orden de desarme abierta.')).toBeVisible()

    await page.getByRole('button', { name: /Marcar listo para compactar/ }).click()
    const ventana = page.getByRole('dialog', { name: '¿Está seguro de compactarlo?' })
    await ventana.getByRole('button', { name: SI }).click()
    await expect(
      ventana.getByText('Decí por qué se compacta: el motivo queda registrado.'),
    ).toBeVisible()
    expect(mandados).toHaveLength(0)
    await ventana.getByLabel('Por qué se compacta').fill('No se justifica desarmarlo')
    await ventana.getByRole('button', { name: SI }).click()

    await expect(
      page.getByText('Tiene algo pendiente: quedó esperando la autorización de un superior.'),
    ).toBeVisible()
    await expect(page.getByRole('link', { name: 'Ver el pedido de autorización' })).toHaveAttribute(
      'href',
      new RegExp(`/autorizaciones/${AUTORIZACION}$`),
    )
    await expect(page.getByRole('button', { name: /Marcar listo para compactar/ })).toHaveCount(0)
    expect(mandados).toMatchObject([
      { clave: 'POST marcar', body: { confirmada: true, motivo: 'No se justifica desarmarlo' } },
    ])
  },
)

test(
  'el vehículo partido se compacta por parte',
  { tag: [...HISTORIAS, '@E2-STK-06'] },
  async ({ page }) => {
    const mandados = await entrar(
      page,
      ['stock.compactar'],
      `./stock/compactacion/vehiculos/${PARTIDO}`,
    )
    await expect(page.getByText(/cada parte se marca y se retira por separado/)).toBeVisible()
    await page.getByRole('button', { name: 'Marcar listo para compactar: Cabina' }).click()
    const ventana = page.getByRole('dialog', { name: '¿Está seguro de compactarlo?' })
    await expect(ventana.getByText('Cabina del RP 99003')).toBeVisible()
    await ventana.getByRole('button', { name: SI }).click()
    const cabina = page.getByRole('region', { name: 'Cabina' })
    await expect(cabina.getByText(/Sigue ocupando su lugar \(Centro · Al fondo\)/)).toBeVisible()
    // El chasis sigue sin marcar.
    await expect(
      page.getByRole('button', { name: 'Marcar listo para compactar: Chasis' }),
    ).toBeVisible()
    expect(mandados).toMatchObject([{ clave: 'POST marcar', body: { estructura: CABINA } }])
  },
)
