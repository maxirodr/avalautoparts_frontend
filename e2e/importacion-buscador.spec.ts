import { expect, test } from '@playwright/test'
import { perfilVendedor } from './support/fixtures'
import { responder, simularApi } from './support/mockApi'
import { lista } from './support/respuestas'

const tipo = (clave: string, nombre: string, columnas: string[], lugar: string | null) => ({
  tipo: clave,
  nombre,
  columnas: columnas.map((columna, i) => ({ nombre: columna, obligatoria: i < 2 })),
  lugar,
  lugares: lugar === null ? [] : [{ uuid: 'lugar-norte', nombre: 'Predio Ficticio Norte' }],
  admite_desde: false,
})
const TIPOS = [
  tipo('posiciones_sector', 'Posiciones de los vehículos por sector', ['rp', 'zona'], 'predio'),
  tipo(
    'planilla_buscador',
    'Planilla del buscador',
    ['rp', 'pieza', 'esta', 'cantidad', 'conservacion', 'observacion', 'dominio'],
    null,
  ),
]

const CORRIDA = {
  uuid: 'corrida-buscador',
  tipo: 'planilla_buscador',
  tipo_nombre: 'Planilla del buscador',
  archivo: 'buscador.csv',
  hoja: null,
  lugar: null,
  desde: null,
  estado: 'con_errores',
  se_puede_confirmar: true,
  filas: { total: 3, validas: 2, rechazadas: 1, salteadas: 0, con_aviso: 1 },
  subida_at: '2026-12-29T13:00:00-03:00',
  aplicada_at: null,
  rechazos_por_motivo: { pieza_sin_equivalencia: 1 },
  avisos_por_motivo: { ya_revisada: 1 },
}

const FILAS = [
  {
    numero: 2,
    estado: 'valida',
    celdas: { RP: '990001', Pieza: 'Capot', Esta: 'si' },
    errores: [],
    avisos: [],
  },
  {
    numero: 3,
    estado: 'valida',
    celdas: { RP: '990001', Pieza: 'Motor', Esta: 'no' },
    errores: [],
    avisos: [
      {
        codigo: 'ya_revisada',
        detalle:
          'Una persona ya había revisado esa pieza en el sistema con otro resultado: no se cambió.',
      },
    ],
  },
  {
    numero: 4,
    estado: 'error',
    celdas: { RP: '990001', Pieza: 'Cosa rara', Esta: 'si' },
    errores: [
      {
        codigo: 'pieza_sin_equivalencia',
        detalle: 'La pieza no coincide con una sola del catálogo: hay que sumar su equivalencia.',
      },
    ],
    avisos: [],
  },
]

test(
  'la planilla del buscador se sube con el mismo flujo: sin predio, con vista previa, avisos y confirmación',
  { tag: ['@E2-IMP-01', '@H-SIS-16'] },
  async ({ page }) => {
    const perfil = { ...perfilVendedor(), permisos: ['importacion.ejecutar'] }
    const subidas: unknown[] = []
    let corrida: Record<string, unknown> = CORRIDA
    const ruta = `/importacion/corridas/${CORRIDA.uuid}`
    await simularApi(page, {
      sesion: perfil,
      alEntrar: perfil,
      extra: {
        'GET /importacion/tipos': (route) => responder(route, 200, { data: TIPOS }),
        'POST /importacion/corridas': (route, body) => {
          subidas.push(body)
          return responder(route, 201, { data: corrida, message: 'Planilla leída.' })
        },
        [`GET ${ruta}`]: (route) => responder(route, 200, { data: corrida }),
        [`GET ${ruta}/filas`]: (route) => lista(FILAS)(route),
        [`POST ${ruta}/aplicar`]: (route) => {
          corrida = { ...CORRIDA, estado: 'aplicada', se_puede_confirmar: false }
          return responder(route, 200, { data: corrida, message: 'Importación confirmada.' })
        },
      },
    })
    await page.goto('./importacion')
    await page.getByLabel('Qué planilla es').selectOption({ label: 'Planilla del buscador' })
    await expect(page.getByText('pieza · obligatoria')).toBeVisible()
    // Es del vehículo, no de un predio: no pregunta el lugar ni la fecha.
    await expect(page.getByLabel('Predio')).toHaveCount(0)
    await expect(page.getByLabel('Traer desde')).toHaveCount(0)
    await page.getByLabel('Archivo').setInputFiles({
      name: 'buscador.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('RP;Pieza;Esta\n990001;Capot;si\n990001;Motor;no\n990001;Cosa rara;si\n'),
    })
    await page.getByRole('button', { name: 'Subir y ver la vista previa' }).click()

    await expect(page.getByRole('heading', { name: /^Vista previa/ })).toBeVisible()
    await expect(
      page.getByText('La pieza no coincide con una sola del catálogo: 1 fila'),
    ).toBeVisible()
    await expect(
      page.getByText(
        'Una persona ya había revisado esa pieza con otro resultado: no se cambió: 1 fila',
      ),
    ).toBeVisible()
    await expect(page.locator('body')).toHaveJSProperty('scrollLeft', 0)
    await page.getByRole('button', { name: 'Confirmar la importación' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Sí, cargar' }).click()
    await expect(page.getByText('Importación confirmada.')).toBeVisible()
    expect(subidas).toHaveLength(1)
    expect(String(subidas[0])).toContain('planilla_buscador')
  },
)
