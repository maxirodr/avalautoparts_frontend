import { abrirFicha, darDeAlta } from '../support/personas'
import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

test(
  'quien administra un área ve y da de alta solo a la gente de su área',
  { tag: ['@H-SIS-05', '@H-SIS-12'] },
  async ({ page, browser }) => {
    await entrar(page, ROLES.sis)
    await expect(page.getByRole('button', { name: 'Sistema de Prueba · Centro' })).toBeVisible()
    await darDeAlta(page, {
      nombre: 'Gente de Ventas',
      usuario: 'gente.ventas',
      area: 'Ventas',
      roles: ['Vendedor'],
    })
    await page.getByRole('button', { name: 'Nombrar un administrador de área' }).click()
    const ventana = page.getByRole('dialog')
    await ventana.getByLabel('Área').selectOption({ label: 'Ventas' })
    await ventana.getByLabel('Buscar persona').fill('Vendedor de')
    await ventana.getByRole('checkbox', { name: 'Vendedor de Prueba' }).check()
    await ventana.getByRole('button', { name: 'Guardar los administradores' }).click()
    await expect(ventana).toHaveCount(0)
    await abrirFicha(page, 'Vendedor de Prueba')
    await expect(page.getByRole('region', { name: 'Administra' })).toContainText('Ventas')

    const otroNavegador = await browser.newContext()
    const deVentas = await otroNavegador.newPage()
    await entrar(deVentas, ROLES.ven)
    await expect(
      deVentas.getByRole('button', { name: 'Vendedor de Prueba · Centro' }),
    ).toBeVisible()
    await deVentas.reload()
    await enElMenu(deVentas, 'Usuarios').click()
    await deVentas.getByRole('button', { name: /^Todas/ }).click()
    await expect(deVentas.getByRole('link', { name: 'Gente de Ventas' })).toBeVisible()
    await expect(deVentas.getByRole('link', { name: 'Predio de Prueba' })).toHaveCount(0)
    await expect(
      deVentas.getByRole('button', { name: 'Nombrar un administrador de área' }),
    ).toHaveCount(0)

    // El alta ya viene con su área y no le ofrece roles que no administra.
    await deVentas.getByRole('button', { name: 'Dar de alta una persona' }).click()
    const alta = deVentas.getByRole('dialog')
    await expect(alta.getByLabel('Área').locator('option:checked')).toHaveText('Ventas')
    await expect(alta.getByRole('checkbox', { name: 'Administrador', exact: true })).toHaveCount(0)

    // Y la persona de otra área no la ve ni con la dirección en la mano: es como si no existiera.
    await abrirFicha(page, 'Predio de Prueba')
    const ajena = new URL(page.url()).pathname
    await deVentas.goto(ajena)
    await expect(deVentas.getByRole('heading', { name: 'No lo encontramos' })).toBeVisible()
    const comoAjena = await deVentas.getByRole('main').innerText()
    await deVentas.goto(ajena.replace(/[0-9a-f-]{36}$/, '00000000-0000-4000-8000-000000000000'))
    await expect(deVentas.getByRole('heading', { name: 'No lo encontramos' })).toBeVisible()
    expect(await deVentas.getByRole('main').innerText()).toBe(comoAjena)
    await otroNavegador.close()
  },
)
