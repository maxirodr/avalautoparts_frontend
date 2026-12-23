import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

test('activa los avisos por correo de otra persona', { tag: '@H-SIS-09' }, async ({ page }) => {
  await entrar(page, ROLES.sis)
  await enElMenu(page, 'Usuarios').click()
  await page.getByRole('link', { name: 'Avisos por correo' }).click()
  const correo = page.getByRole('checkbox', { name: 'Avisos por correo para Buscador de Prueba' })
  // Otra historia de la misma base pudo haberlo cambiado: se prueba el cambio desde como esté.
  await expect(correo).toBeEnabled()
  const antes = await correo.isChecked()
  await correo.click()

  await expect(page.getByText('Se guardó la preferencia de correo.')).toBeVisible()
  await page.reload()
  await expect(correo).toBeChecked({ checked: !antes })

  await correo.click()
  await expect(page.getByText('Se guardó la preferencia de correo.')).toBeVisible()
  await expect(correo).toBeChecked({ checked: antes })
})

test('cambia el texto de un aviso y el cambio queda', async ({ page }) => {
  await entrar(page, ROLES.sis)
  await enElMenu(page, 'Textos de avisos').click()
  const editar = page.getByRole('button', {
    name: 'Editar el texto de Aviso de prueba al tramitador',
  })
  await editar.click()
  await page
    .getByRole('textbox', { name: 'Texto' })
    .fill('Buen día, el {dominio} ya está en el predio.')
  await page.getByRole('button', { name: 'Guardar el texto' }).click()

  await expect(page.getByText('Se guardó el texto del aviso.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Buen día, el {dominio} ya está en el predio.')).toBeVisible()
})
