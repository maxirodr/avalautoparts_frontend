import { expect, test, type Page } from '@playwright/test'
import { perfilVendedor } from './support/fixtures'
import { responder, simularApi } from './support/mockApi'
import { lista } from './support/respuestas'

const tipoPosiciones = {
  tipo: 'posiciones_sector',
  nombre: 'Posiciones de los vehículos por sector',
  columnas: [
    { nombre: 'rp', obligatoria: true },
    { nombre: 'zona', obligatoria: true },
    { nombre: 'sector', obligatoria: true },
  ],
  lugar: 'predio',
  lugares: [{ uuid: 'lugar-norte', nombre: 'Predio Ficticio Norte' }],
  admite_desde: false,
}

const subida = {
  uuid: 'corrida-e2e-1',
  tipo: 'posiciones_sector',
  tipo_nombre: tipoPosiciones.nombre,
  archivo: 'posiciones-norte.csv',
  hoja: null,
  lugar: 'Predio Ficticio Norte',
  desde: null,
  estado: 'con_errores',
  se_puede_confirmar: true,
  filas: { total: 2, validas: 1, rechazadas: 1, salteadas: 0, con_aviso: 0 },
  subida_at: '2026-12-29T13:00:00-03:00',
  aplicada_at: null,
  rechazos_por_motivo: { invalido_zona: 1 },
  avisos_por_motivo: [],
}

const filas = [
  {
    numero: 2,
    estado: 'valida',
    celdas: { RP: '990001', Zona: 'A', Sector: '1' },
    errores: [],
    avisos: [],
  },
  {
    numero: 3,
    estado: 'error',
    celdas: { RP: '990002', Zona: '12', Sector: '1' },
    errores: [
      { codigo: 'invalido_zona', detalle: '"zona" no es válido: se espera la letra de la zona.' },
    ],
    avisos: [],
  },
]

/** El backend simulado recuerda lo subido y lo confirmado, como el de verdad. */
async function abrirLaHerramienta(page: Page) {
  const perfil = { ...perfilVendedor(), permisos: ['importacion.ejecutar'] }
  let corrida: Record<string, unknown> | null = null
  const ruta = `/importacion/corridas/${subida.uuid}`
  await simularApi(page, {
    sesion: perfil,
    alEntrar: perfil,
    extra: {
      'GET /importacion/tipos': (route) => responder(route, 200, { data: [tipoPosiciones] }),
      'POST /importacion/corridas': (route, body) => {
        corrida = subida
        const conArchivo = typeof body === 'string' && body.includes('posiciones-norte.csv')
        return conArchivo
          ? responder(route, 201, { data: corrida, message: 'Planilla leída.' })
          : responder(route, 422, {
              message: 'Elegí el archivo.',
              errors: { archivo: ['Elegí el archivo.'] },
            })
      },
      'GET /importacion/corridas': (route) => lista(corrida === null ? [] : [corrida])(route),
      [`GET ${ruta}`]: (route) => responder(route, 200, { data: corrida }),
      [`GET ${ruta}/filas`]: (route) => lista(filas)(route),
      [`POST ${ruta}/aplicar`]: (route) => {
        corrida = {
          ...subida,
          estado: 'aplicada',
          se_puede_confirmar: false,
          aplicada_at: '2026-12-29T13:05:00-03:00',
        }
        return responder(route, 200, { data: corrida, message: 'Importación confirmada.' })
      },
    },
  })
  await page.goto('./importacion')
}

test('sube la planilla de un predio, revisa la vista previa y la confirma', async ({ page }) => {
  await abrirLaHerramienta(page)
  await expect(page.getByRole('heading', { name: 'Herramienta de importación' })).toBeVisible()
  await page.getByLabel('Qué planilla es').selectOption({ label: tipoPosiciones.nombre })
  await expect(page.getByText('rp · obligatoria')).toBeVisible()
  await page.getByLabel('Predio').selectOption({ label: 'Predio Ficticio Norte' })
  await page.getByLabel('Archivo').setInputFiles({
    name: 'posiciones-norte.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('RP;Zona;Sector\n990001;A;1\n990002;12;1\n'),
  })
  await page.getByRole('button', { name: 'Subir y ver la vista previa' }).click()

  await expect(page.getByRole('heading', { name: /^Vista previa/ })).toBeVisible()
  await expect(page.getByText('«zona» no es válido: 1 fila')).toBeVisible()
  await expect(page.getByText('"zona" no es válido: se espera la letra de la zona.')).toBeVisible()
  await page.getByRole('button', { name: 'Confirmar la importación' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Sí, cargar' }).click()
  await expect(page.getByText('Importación confirmada.')).toBeVisible()
  await expect(page.getByText('Cargada', { exact: true }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Confirmar la importación' })).toHaveCount(0)

  await page.getByRole('link', { name: 'Registro de corridas' }).click()
  await expect(page.getByRole('table', { name: 'Corridas de importación' })).toContainText(
    'Cargada',
  )
  await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
})

test('quien no tiene el permiso de importar no la ve en el menú ni la abre por la dirección', async ({
  page,
}) => {
  const perfil = { ...perfilVendedor(), permisos: ['stock.consultar'] }
  await simularApi(page, { sesion: perfil, alEntrar: perfil })
  await page.goto('./importacion')
  await expect(page.getByRole('heading', { name: 'No tenés permiso para ver esto' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Importación' })).toHaveCount(0)
})
