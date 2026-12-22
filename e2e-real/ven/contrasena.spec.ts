import { enlaceDelCorreo } from '../support/correo'
import { ROLES } from '../support/roles'
import { contrasenaE2e, entrar, expect, test } from '../support/test'

test(
  'quien olvida la contraseña la recupera sola, con el enlace que le llega por correo',
  { tag: '@H-SIS-10' },
  async ({ page }) => {
    await page.goto('./entrar')
    await page.getByRole('link', { name: 'Olvidé mi contraseña' }).click()
    await page.getByLabel('Correo').fill('vendedor@e2e.test')
    await page.getByRole('button', { name: 'Mandarme el enlace' }).click()
    await expect(page.getByText(/le llegó un enlace para elegir una contraseña/)).toBeVisible()

    await page.goto(await enlaceDelCorreo('vendedor@e2e.test'))
    // La misma de siempre: los demás specs siguen entrando con este usuario.
    await page.getByLabel('Contraseña nueva', { exact: true }).fill(contrasenaE2e())
    await page.getByLabel('Repetí la contraseña nueva').fill(contrasenaE2e())
    await page.getByRole('button', { name: 'Guardar la contraseña' }).click()
    await page.getByRole('link', { name: 'Entrar' }).click()
    await entrar(page, ROLES.ven)
    await expect(page.getByRole('button', { name: 'Vendedor de Prueba · Centro' })).toBeVisible()
  },
)
