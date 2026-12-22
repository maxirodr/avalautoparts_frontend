import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

test('define un plazo sin valor: deja de verse sin definir y queda guardado', async ({ page }) => {
  await entrar(page, ROLES.sis)
  await enElMenu(page, 'Parámetros').click()
  const fila = page.getByRole('row', { name: /Días de demora entre la compra y la venta de un 08/ })
  await expect(fila).toContainText('Sin definir')
  await expect(fila).toContainText('No avisa si un 08')
  await fila.getByRole('button').click()
  const ventana = page.getByRole('dialog')
  await ventana.getByLabel('Valor').fill('20')
  await ventana.getByRole('button', { name: 'Guardar' }).click()
  await expect(ventana).toHaveCount(0)
  await expect(fila).toContainText('20 días')
  await page.reload()
  await expect(fila).toContainText('20 días')
})
