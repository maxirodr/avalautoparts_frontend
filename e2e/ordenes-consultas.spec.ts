import { expect, test, type Page } from '@playwright/test'
import { consultasSimuladas } from './support/consultasSimuladas'
import { fotoDePrueba } from './support/foto'
import { simularApi } from './support/mockApi'
import {
  BUSCADORA,
  consulta,
  mensaje,
  perfilCon,
  VENDEDORA,
  type ConsultaSimulada,
} from './support/ordenesDatos'
import { ordenesSimuladas } from './support/ordenesSimuladas'
import { dato } from './support/respuestas'

type Mandados = { clave: string; body: unknown }[]

const DEL_VENDEDOR = [
  'stock.consultar',
  'ordenes.consultar',
  'ordenes.crear',
  'ordenes.ver_propias',
]
const DEL_BUSCADOR = ['ordenes.responder_consulta', 'ordenes.trabajar', 'stock.confirmar_pieza']
const PREGUNTA = '¿El capot tiene la traba? El cliente la quiere completa.'

async function abrir(
  page: Page,
  quien: typeof VENDEDORA,
  permisos: string[],
  donde: string,
  consultas: ConsultaSimulada[] = [consulta('consulta-1')],
) {
  const mandados: Mandados = []
  const sesion = perfilCon(quien, permisos)
  await simularApi(page, {
    sesion,
    alEntrar: sesion,
    extra: {
      ...ordenesSimuladas(mandados),
      ...consultasSimuladas(mandados, quien, consultas),
      'GET /ordenes/trabajo-del-dia': (route) =>
        dato({
          consultas: consultas.filter(({ estado }) => estado === 'abierta'),
          ordenes: [],
          en_curso: [],
          cliente_esperando: 0,
          terminadas_hoy: 0,
        })(route),
    },
  })
  await page.goto(donde)
  return mandados
}

const respondida = () =>
  consulta('consulta-1', {
    estado: 'respondida',
    buscador: BUSCADORA,
    minutos_de_respuesta: 26,
    respondida_at: new Date().toISOString(),
    pieza: { ...consulta('x').pieza, a_confirmar: false },
    mensajes: [
      mensaje('mensaje-1', VENDEDORA, false, PREGUNTA),
      mensaje('mensaje-2', BUSCADORA, true, 'Está, pero sin la traba.', true),
    ],
  })

test(
  'el vendedor consulta al buscador desde la ficha de la pieza y la consulta queda esperando respuesta',
  { tag: ['@H-VEN-06'] },
  async ({ page }) => {
    const mandados = await abrir(page, VENDEDORA, DEL_VENDEDOR, './stock/piezas/pieza-1', [])
    await page.getByRole('link', { name: 'Consultar al buscador o pedir el desarme' }).click()
    await expect(page.getByRole('heading', { name: 'Pedir una orden de desarme' })).toBeVisible()
    await expect(page.getByLabel('Pieza que se pide')).toHaveValue('pieza-1')
    const consultar = page.getByRole('button', { name: 'Consultar al buscador' })
    expect((await consultar.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await consultar.click()

    const ventana = page.getByRole('dialog', { name: 'Consultar al buscador' })
    const enviar = ventana.getByRole('button', { name: 'Enviar la consulta' })
    expect((await enviar.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await enviar.click()
    await expect(ventana.getByText('Escribí la consulta.')).toBeVisible()
    await ventana.getByLabel('Tu consulta').fill(PREGUNTA)
    await enviar.click()

    await expect(page.getByRole('heading', { name: 'Consulta al buscador' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'RP 99001 · Capot' })).toBeVisible()
    const hilo = page.getByRole('list', { name: 'Mensajes' })
    await expect(hilo.getByText('Vendedor · Vendedora Prueba')).toBeVisible()
    await expect(hilo.getByText(PREGUNTA)).toBeVisible()
    await expect(page.getByLabel('Conversación').getByText('Esperando respuesta')).toBeVisible()
    await expect(page.getByLabel('Vehículo consultado').getByText('Todavía nadie')).toBeVisible()
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
    expect(mandados).toEqual([
      {
        clave: 'POST /ordenes/consultas',
        body: {
          caso_uuid: 'caso-1',
          pieza_catalogo_uuid: 'catalogo-pieza-1',
          pieza_uuid: 'pieza-1',
          texto: PREGUNTA,
        },
      },
    ])
  },
)

test(
  'el buscador abre la consulta desde su trabajo de hoy, responde con foto y confirma la pieza sugerida',
  { tag: ['@H-BUS-02', '@H-BUS-03', '@H-BUS-05', '@H-BUS-08'] },
  async ({ page }) => {
    const mandados = await abrir(page, BUSCADORA, DEL_BUSCADOR, './ordenes/trabajo')
    const pendientes = page.getByRole('region', { name: 'Consultas por responder' })
    await expect(pendientes.getByText(`«${PREGUNTA}»`)).toBeVisible()
    await expect(pendientes.getByText('Parque Industrial · D-2')).toBeVisible()
    await pendientes.getByRole('link', { name: /Capot/ }).click()

    await expect(page.getByText('Se entrega: SIN LA TRABA')).toBeVisible()
    await expect(page.getByText('Pieza a confirmar')).toBeVisible()
    const responder = page.getByRole('button', { name: 'Responder', exact: true })
    expect((await responder.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await responder.click()
    await expect(page.getByText('Escribí algo o mandá una foto.')).toBeVisible()
    await page.getByLabel('Tu respuesta').fill('Está, pero sin la traba.')
    await page.getByLabel('Sacar una foto').setInputFiles(fotoDePrueba)
    await expect(page.getByText('Va con la foto foto.png.')).toBeVisible()
    await responder.click()

    await expect(page.getByText('Respuesta enviada al vendedor.')).toBeVisible()
    await expect(page.getByText('Respondida · tardó 26 min')).toBeVisible()
    const hilo = page.getByRole('list', { name: 'Mensajes' })
    await expect(hilo.getByText('Buscador · Buscadora Prueba')).toBeVisible()
    await expect(hilo.getByRole('img', { name: 'Foto que mandó Buscadora Prueba' })).toBeVisible()
    // Quien responde no cierra ni pide el desarme: eso es de quien preguntó.
    await expect(page.getByRole('button', { name: 'Dar por cerrada' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Pedir la orden de desarme' })).toHaveCount(0)

    const confirmar = page.getByRole('button', { name: 'Confirmar que la pieza está' })
    expect((await confirmar.boundingBox())?.height).toBeGreaterThanOrEqual(48)
    await confirmar.click()
    await expect(page.getByText('Pieza confirmada en el stock.')).toBeVisible()
    await expect(page.getByText('Pieza a confirmar')).toHaveCount(0)
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
    expect(mandados).toEqual([
      {
        clave: 'POST /ordenes/consultas/consulta-1/mensajes',
        body: { texto: 'Está, pero sin la traba.', conFoto: true },
      },
      { clave: 'POST /ordenes/consultas/consulta-1/confirmar-pieza', body: null },
    ])
  },
)

test(
  'el vendedor ve la respuesta con la foto y cuánto tardó, y da la consulta por cerrada',
  { tag: ['@H-VEN-06', '@H-BUS-03'] },
  async ({ page }) => {
    const consultas = [respondida()]
    const mandados = await abrir(page, VENDEDORA, DEL_VENDEDOR, './ordenes/consultas', consultas)
    await expect(page.getByText('No hay consultas acá')).toBeVisible()
    await page.getByRole('tab', { name: 'Respondidas' }).click()
    const fila = page.getByRole('listitem', { name: 'Capot' })
    await expect(
      fila.getByText(/Preguntó Vendedora Prueba · hace 26 min · respondida en 26 min/),
    ).toBeVisible()
    await fila.getByRole('link').click()

    await expect(page.getByText('Está, pero sin la traba.')).toBeVisible()
    await expect(page.getByRole('img', { name: 'Foto que mandó Buscadora Prueba' })).toBeVisible()
    await expect(page.getByLabel('Vehículo consultado').getByText('Buscadora Prueba')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Pedir la orden de desarme' })).toBeVisible()
    await page.getByRole('button', { name: 'Dar por cerrada' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Dar por cerrada' }).click()

    await expect(page.getByText('Consulta cerrada.')).toBeVisible()
    await expect(page.getByRole('form', { name: 'Escribirle al buscador' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Pedir la orden de desarme' })).toHaveCount(0)
    expect(mandados).toEqual([{ clave: 'POST /ordenes/consultas/consulta-1/cerrar', body: null }])
  },
)

test(
  'de la consulta respondida el vendedor pasa al pedido de desarme, que queda atado a la consulta',
  { tag: ['@H-VEN-06', '@H-VEN-07'] },
  async ({ page }) => {
    const consultas = [respondida()]
    const mandados = await abrir(
      page,
      VENDEDORA,
      DEL_VENDEDOR,
      './ordenes/consultas/consulta-1',
      consultas,
    )
    await page.getByRole('link', { name: 'Pedir la orden de desarme' }).click()
    await expect(page.getByLabel('Pieza que se pide')).toHaveValue('pieza-1')
    await page.getByRole('button', { name: 'Enviar la orden al predio' }).click()
    await expect(page.getByText('Pedido enviado al predio.')).toBeVisible()
    expect(mandados.map(({ body }) => body)).toMatchObject([
      { pieza_uuid: 'pieza-1', consulta_uuid: 'consulta-1' },
    ])
  },
)

test('sin permiso, las consultas no se ven', { tag: ['@H-VEN-06'] }, async ({ page }) => {
  await abrir(page, VENDEDORA, ['stock.consultar'], './ordenes/consultas')
  await expect(page.getByRole('heading', { name: 'No tenés permiso para ver esto' })).toBeVisible()
  await page.goto('./ordenes/consultas/consulta-1')
  await expect(page.getByRole('heading', { name: 'No tenés permiso para ver esto' })).toBeVisible()
})
