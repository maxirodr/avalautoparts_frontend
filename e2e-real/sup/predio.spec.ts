import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

test(
  've la ocupación, qué hay en un sector y dónde está un vehículo',
  { tag: '@H-SUP-04' },
  async ({ page }) => {
    await entrar(page, ROLES.sup)
    await enElMenu(page, 'Predio').click()
    const parque = page.getByRole('region', { name: 'Parque Industrial' })
    await expect(parque.getByRole('button', { name: /^D-1/ })).toContainText('Completo')
    // Otro rol puede haberlo movido antes: se abre el sector donde dice que está.
    await page.getByLabel('¿Dónde está?').fill('900006')
    await page.keyboard.press('Enter')
    const donde = page.getByRole('list', { name: 'Resultado' }).getByText(/Parque Industrial · /)
    await expect(donde).toBeVisible()
    const sector = (await donde.innerText()).split('Parque Industrial · ')[1]?.trim() ?? ''
    await parque.getByRole('button', { name: new RegExp(`^${sector}`) }).click()
    await expect(page.getByRole('dialog').getByText('RP 900006')).toBeVisible()
    await page.keyboard.press('Escape')

    await page.getByRole('main').getByRole('link', { name: 'Recepciones del día' }).click()
    await expect(page.getByRole('row').filter({ hasText: '900006' })).toBeVisible()
  },
)

test(
  've señalado el vehículo que llegó sin estar cargado',
  { tag: '@H-SUP-06' },
  async ({ page, browser }) => {
    const comentario = `Llegó sin orden ${String(Date.now())}`
    const predio = await browser.newPage()
    await entrar(predio, ROLES.pre)
    await enElMenu(predio, 'Recepción').click()
    await predio.getByLabel('Patente del vehículo que llega').fill('ZZ998AA')
    await predio.getByRole('button', { name: 'Buscar', exact: true }).click()
    await predio.getByRole('button', { name: 'Registrar por identificar' }).click()
    await predio.getByRole('button', { name: /^D-2/ }).click()
    await predio.getByRole('button', { name: /^Seguir/ }).click()
    await predio.getByLabel('Comentario del receptor').fill(comentario)
    await predio.getByRole('button', { name: 'Dar por recibido' }).click()
    await expect(predio.getByText(/^Registrado\. Le avisamos a administración/)).toBeVisible()
    await predio.close()

    await entrar(page, ROLES.sup)
    await enElMenu(page, 'Predio').click()
    await expect(page.getByRole('region', { name: 'Por identificar' })).toContainText(comentario)
  },
)

test('arma una zona con su sector y le cambia el tope', { tag: '@H-SUP-05' }, async ({ page }) => {
  await entrar(page, ROLES.sup)
  await enElMenu(page, 'Zonas y sectores').click()
  await page.getByLabel('Ubicación').selectOption({ label: 'La Loma' })
  await page.getByRole('button', { name: 'Agregar zona' }).click()
  await page.getByLabel('Letra').fill('a')
  await page.getByLabel('Tope de vehículos').fill('12')
  await page.getByRole('button', { name: 'Guardar' }).click()
  const zona = page.getByRole('region', { name: 'Zona A' })
  await expect(zona).toContainText('Tope: 12')

  await zona.getByRole('button', { name: 'Agregar sector' }).click()
  await page.getByLabel('Número').fill('1')
  await page.getByLabel('Tope de vehículos').fill('5')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await zona.getByRole('button', { name: /^A-1/ }).click()
  await page.getByLabel('Tope de vehículos').fill('7')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(zona.getByRole('button', { name: /^A-1/ })).toContainText('Tope: 7')
  await page.reload()
  await expect(zona.getByRole('button', { name: /^A-1/ })).toContainText('Tope: 7')
})

test(
  'marca una ubicación como depósito y le suma una estantería',
  { tag: '@H-SUP-27' },
  async ({ page }) => {
    await entrar(page, ROLES.sup)
    await enElMenu(page, 'Zonas y sectores').click()
    await page.getByLabel('Ubicación').selectOption({ label: 'Garrafas' })
    await page.getByRole('button', { name: 'Editar la ubicación' }).click()
    await page.getByLabel('Guarda autopartes').check()
    await page.getByRole('button', { name: 'Guardar' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)

    await enElMenu(page, 'Estanterías').click()
    await page.getByRole('button', { name: 'Agregar estantería en Garrafas' }).click()
    await page.getByLabel('Nombre').fill('Estantería 1')
    await page.getByLabel(/^Cuántas piezas entran/).fill('30')
    await page.getByRole('button', { name: 'Guardar' }).click()
    await expect(page.getByRole('row').filter({ hasText: 'Estantería 1' })).toContainText(
      '30 libres',
    )
  },
)
