import { abrirCaso, darDeAltaCaso, rpDeLaFicha } from '../support/casos'
import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

test.beforeEach(async ({ page }) => {
  await entrar(page, ROLES.adm)
})

test('da de alta un caso, lo encuentra en la bandeja y le corrige un dato', async ({ page }) => {
  const primero = await darDeAltaCaso(page, 'ZZ201ZZ')
  const segundo = await darDeAltaCaso(page, 'ZZ202ZZ')
  expect(Number(segundo)).toBe(Number(primero) + 1)

  await abrirCaso(page, 'ZZ201ZZ')
  await page.getByRole('link', { name: 'Corregir los datos' }).click()
  await page.getByLabel('Año').fill('2020')
  await page.getByRole('button', { name: 'Guardar los cambios' }).click()
  await expect(page.getByText('Marca Ficticia Modelo Uno 2020')).toBeVisible()
})

test('lo cargado a medias queda guardado y se retoma desde otra computadora', async ({
  page,
  browser,
}) => {
  await enElMenu(page, 'Casos').click()
  await page.getByRole('link', { name: 'Nuevo caso' }).click()
  await page.getByLabel('Dominio').fill('ZZ203ZZ')
  await page.getByRole('button', { name: 'Guardar borrador' }).click()
  await expect(page.getByText('El borrador quedó guardado.')).toBeVisible()

  const otra = await browser.newPage()
  await entrar(otra, ROLES.adm)
  await enElMenu(otra, 'Casos').click()
  await otra.getByRole('link', { name: 'Nuevo caso' }).click()
  await expect(otra.getByText('Seguís desde lo último que se guardó.')).toBeVisible()
  await expect(otra.getByLabel('Dominio')).toHaveValue('ZZ203ZZ')
  await otra.getByRole('button', { name: 'Empezar de nuevo' }).click()
  await expect(otra.getByLabel('Dominio')).toHaveValue('')
  await otra.close()
})

test('completa el vehículo que llegó sin caso y recién ahí toma el RP', async ({ page }) => {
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
})

test('sube un documento y lo abre', async ({ page }) => {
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
  test('sube una foto vertical, queda en 3×2 y se vuelve a encuadrar', async ({ page }) => {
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
  })
}
