import {
  abrirCaso,
  abrirElAlta,
  COMPANIA,
  darDeAltaCaso,
  rpDeLaFicha,
  TRAMITADOR,
} from '../support/casos'
import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

test.beforeEach(async ({ page }) => {
  await entrar(page, ROLES.adm)
})

test(
  'da de alta un caso, lo encuentra en la bandeja y le corrige un dato',
  { tag: ['@H-ADM-01', '@H-ADM-02'] },
  async ({ page }) => {
    const primero = await darDeAltaCaso(page, 'ZZ201ZZ')
    const segundo = await darDeAltaCaso(page, 'ZZ202ZZ')
    expect(Number(segundo)).toBe(Number(primero) + 1)

    await abrirCaso(page, 'ZZ201ZZ')
    await page.getByRole('link', { name: 'Corregir los datos' }).click()
    await page.getByLabel('Año').fill('2020')
    await page.getByRole('button', { name: 'Guardar los cambios' }).click()
    await expect(page.getByText('Marca Ficticia Modelo Uno 2020')).toBeVisible()
  },
)

test(
  'lo cargado a medias queda guardado y se retoma desde otra computadora',
  { tag: ['@H-ADM-03'] },
  async ({ page, browser }) => {
    await abrirElAlta(page)
    await page.getByLabel('Dominio').fill('ZZ203ZZ')
    await page.getByRole('button', { name: 'Guardar borrador' }).click()
    await expect(page.getByText('El borrador quedó guardado.')).toBeVisible()

    const otra = await browser.newPage()
    await entrar(otra, ROLES.adm)
    await abrirElAlta(otra)
    await expect(otra.getByText('Seguís desde lo último que se guardó.')).toBeVisible()
    await expect(otra.getByLabel('Dominio')).toHaveValue('ZZ203ZZ')
    await otra.getByRole('button', { name: 'Empezar de nuevo' }).click()
    await expect(otra.getByLabel('Dominio')).toHaveValue('')
    await otra.close()
  },
)

test(
  'completa el vehículo que llegó sin caso y recién ahí toma el RP',
  { tag: ['@H-ADM-21'] },
  async ({ page }) => {
    await enElMenu(page, 'Casos').click()
    await page.getByRole('button', { name: /^Por identificar/ }).click()
    await page
      .getByRole('row', { name: /ZZ111ZZ/ })
      .getByRole('link', { name: 'Sin RP' })
      .click()
    await page.getByRole('link', { name: 'Completar el caso' }).click()
    await expect(page.getByLabel('Dominio')).toHaveValue('ZZ111ZZ')
    await page.getByLabel('Tipo de caso').selectOption('04D')
    await page.getByRole('button', { name: 'Completar el caso' }).click()
    await rpDeLaFicha(page)
  },
)

test('sube un documento y lo abre', { tag: ['@H-ADM-07'] }, async ({ page }) => {
  await darDeAltaCaso(page, 'ZZ204ZZ')
  await page.getByRole('link', { name: 'Documentos y fotos' }).click()
  await page.getByRole('button', { name: 'Subir un documento' }).click()
  const ventana = page.getByRole('dialog')
  const tipo = ventana.getByLabel('Qué documento es')
  await tipo.selectOption({ index: 1 })
  await ventana.getByLabel('Archivo').setInputFiles({
    name: 'papel.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n'),
  })
  await ventana.getByRole('button', { name: 'Subir' }).click()
  await expect(page.getByText('El documento quedó guardado.')).toBeVisible()

  const enlace = page.getByRole('link', { name: /^Abrir / })
  const ruta = (await enlace.getAttribute('href')) ?? ''
  // Desde la página: el host del runner solo lo resuelve el navegador.
  const tipoDelArchivo = await page.evaluate(
    `fetch(${JSON.stringify(ruta)}).then((r) => r.ok && r.headers.get('content-type'))`,
  )
  expect(tipoDelArchivo).toContain('application/pdf')
})

// Necesita Imagick en el PHP del runner (docs/e2e-real.md): sin él, la prueba no se corre.
if (process.env.E2E_IMAGICK_DIR !== undefined) {
  test(
    'sube una foto vertical, queda en 3×2 y se vuelve a encuadrar',
    { tag: ['@H-ADM-09'] },
    async ({ page }) => {
      await darDeAltaCaso(page, 'ZZ205ZZ')
      await page.getByRole('link', { name: 'Documentos y fotos' }).click()
      // Cualquier imagen vertical sirve: un pedazo de la misma pantalla.
      const vertical = await page.screenshot({
        type: 'jpeg',
        clip: { x: 0, y: 0, width: 400, height: 600 },
      })
      await page.getByLabel('Sumar fotos').setInputFiles({
        name: 'frente.jpg',
        mimeType: 'image/jpeg',
        buffer: vertical,
      })
      await expect(page.getByText('Se guardó 1 foto.')).toBeVisible()
      const foto = page.getByRole('img', { name: 'Foto 1 del vehículo' })
      await expect
        .poll(() =>
          page.evaluate(
            "(() => { const f = document.querySelector('.casos-fotos img'); return f.naturalWidth / f.naturalHeight })()",
          ),
        )
        .toBeCloseTo(1.5, 1)

      await page.getByRole('button', { name: 'Encuadrar la foto 1' }).click()
      await page.getByRole('slider', { name: 'Arriba o abajo' }).fill('0')
      await page.getByRole('button', { name: 'Usar este recorte' }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(foto).toBeVisible()
    },
  )
}

test(
  'no puede marcar ni levantar un caso complicado: los botones no aparecen',
  { tag: ['@H-ADM-36'] },
  async ({ page }) => {
    await darDeAltaCaso(page, 'ZZ285ZZ')
    await expect(page.getByRole('button', { name: 'Registrar un movimiento' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Marcar como caso complicado' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Levantar la marca' })).toHaveCount(0)
  },
)

test(
  'un 04CAM guarda sus dos formularios y se sabe cuál es del chasis y cuál del motor',
  { tag: ['@H-ADM-04'] },
  async ({ page }) => {
    await abrirElAlta(page)
    await page.getByLabel('Tipo de caso').selectOption('04CAM')
    const formularios: [string, string][] = [
      ['Chasis', 'F-CHASIS-286'],
      ['Motor', 'F-MOTOR-286'],
    ]
    for (const [parte, numero] of formularios) {
      await page
        .getByRole('group', { name: `Formulario · ${parte}` })
        .getByLabel('Número de formulario')
        .fill(numero)
    }
    await page.getByLabel('Dominio').fill('ZZ286ZZ')
    await page.getByLabel('Marca', { exact: true }).selectOption('Marca Ficticia')
    await page.getByLabel('Modelo', { exact: true }).selectOption('Modelo Uno')
    await page.getByLabel('Año').fill('2019')
    await page.getByLabel('Compañía').selectOption(COMPANIA)
    await page.getByLabel('Tramitador').selectOption(TRAMITADOR)
    await page.getByLabel('Número de siniestro').fill('SIN-ZZ286ZZ')
    await page.getByRole('button', { name: 'Dar de alta el caso' }).click()
    await rpDeLaFicha(page)
    await expect(page.getByRole('region', { name: 'Formulario · Chasis' })).toContainText(
      'F-CHASIS-286',
    )
    await expect(page.getByRole('region', { name: 'Formulario · Motor' })).toContainText(
      'F-MOTOR-286',
    )
  },
)
