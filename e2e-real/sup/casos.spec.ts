import { ROLES } from '../support/roles'
import { abrirCaso, darDeAltaCaso } from '../support/casos'
import { entrar, expect, test } from '../support/test'

test(
  'marca un caso como complicado con su motivo y después levanta la marca',
  { tag: ['@H-SUP-22'] },
  async ({ page, browser }) => {
    const adm = await browser.newPage()
    await entrar(adm, ROLES.adm)
    await darDeAltaCaso(adm, 'ZZ231ZZ')
    await adm.close()

    await entrar(page, ROLES.sup)
    await abrirCaso(page, 'ZZ231ZZ')
    await page.getByRole('button', { name: 'Marcar como caso complicado' }).click()
    const ventana = page.getByRole('dialog')
    await ventana.getByLabel('Motivo').fill('El dominio no coincide con el título')
    await ventana.getByRole('button', { name: 'Marcar como caso complicado' }).click()
    await expect(page.getByRole('region', { name: 'Caso complicado' })).toContainText(
      'El dominio no coincide con el título',
    )

    await page.getByRole('button', { name: 'Levantar la marca' }).click()
    await ventana.getByRole('button', { name: 'Levantar la marca' }).click()
    await expect(page.getByRole('region', { name: 'Caso complicado' })).toHaveCount(0)
  },
)
