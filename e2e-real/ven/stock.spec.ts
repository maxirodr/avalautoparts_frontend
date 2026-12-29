import { fotoDePrueba } from '../../e2e/support/foto'
import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

test(
  'contesta si la pieza está y dónde, abre su ficha y al volver la búsqueda sigue',
  { tag: '@H-VEN-02' },
  async ({ page }) => {
    await entrar(page, ROLES.ven)
    await enElMenu(page, 'Stock').click()
    await page.getByLabel('¿Qué buscan?').fill('modelo e2e 2019')
    await page.keyboard.press('Enter')

    // Solo las de vehículos que ya están en el predio, con su lugar; las de los que no llegaron
    // no se ofrecen. Otras historias confirman o mueven piezas en la misma base: se cuenta lo que hay.
    const dondeEsta = page.getByRole('main').getByText(/Parque Industrial · /)
    await expect(dondeEsta.first()).toBeVisible()
    const cuantas = await dondeEsta.count()
    await expect(page.getByText(/ZZ905ZZ|RP 900005/)).toHaveCount(0)
    await expect(page.getByText(/precio|\$/i)).toHaveCount(0)

    await page
      .getByRole('main')
      .getByRole('link')
      .filter({ hasNotText: /Volver/ })
      .first()
      .click()
    await expect(page.getByText('Ficha de la pieza')).toBeVisible()
    await expect(page.getByText(/^RP 9000\d\d/).first()).toBeVisible()
    await expect(page.getByRole('region', { name: 'Su historia' })).toBeVisible()
    await page.goBack()
    await expect(dondeEsta).toHaveCount(cuantas)
  },
)

test('lo que no está en el stock lo dice', async ({ page }) => {
  await entrar(page, ROLES.ven)
  await enElMenu(page, 'Stock').click()
  await page.getByLabel('¿Qué buscan?').fill('RP 999999')
  await page.keyboard.press('Enter')
  await expect(page.getByText('No está en el stock')).toBeVisible()
})

test(
  'descarga la foto de la pieza para mandársela al cliente',
  { tag: '@H-VEN-04' },
  async ({ page, browser }) => {
    // Predio le saca la foto a una pieza del RP 900007, que es solo de esta prueba.
    const predio = await browser.newPage()
    await entrar(predio, ROLES.pre)
    await enElMenu(predio, 'Piezas sugeridas').click()
    await predio.getByRole('link', { name: /RP 900007/ }).click()
    const pieza = predio.getByRole('list', { name: 'Piezas a confirmar' }).locator('> li').first()
    const nombre = (await pieza.getAttribute('aria-label')) ?? ''
    await pieza.getByRole('button', { name: 'Está', exact: true }).click()
    await pieza.getByLabel('Sacar foto').setInputFiles(fotoDePrueba)
    await expect(pieza.getByText('Foto guardada.')).toBeVisible()
    await predio.close()

    await entrar(page, ROLES.ven)
    await enElMenu(page, 'Stock').click()
    await page.getByLabel('¿Qué buscan?').fill('900007')
    await page.keyboard.press('Enter')
    await page.getByRole('link', { name: nombre, exact: true }).click()
    await expect(page.getByText('Ficha de la pieza')).toBeVisible()
    const foto = page.getByRole('region', { name: 'Foto' })
    await expect(foto.getByRole('img', { name: nombre })).toBeVisible()
    const descarga = page.waitForEvent('download')
    await foto.getByRole('button', { name: 'Descargar la foto' }).click()
    expect((await descarga).suggestedFilename()).toBe(`${nombre} RP 900007.jpg`)
  },
)
