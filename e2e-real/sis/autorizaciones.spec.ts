import { ROLES } from '../support/roles'
import { entrar, expect, test } from '../support/test'

/** Pedir, autorizar y rechazar una de verdad está en `adm/anulacion.spec.ts`. Anular un caso es la única acción de la Entrega 1 que pide autorización, y no se puede apagar. */
test('anular un caso siempre pide autorización y el casillero no se puede destildar', async ({
  page,
}) => {
  await entrar(page, ROLES.sis)
  await page.getByRole('button', { name: 'Sistema de Prueba · Centro' }).click()
  await page.getByRole('link', { name: 'Autorizaciones' }).click()
  await page.getByRole('button', { name: 'Qué pide autorización' }).click()
  const tabla = page.getByRole('table', { name: 'Qué pide autorización' })
  await expect(tabla.getByText('Siempre pide autorización')).toBeVisible()
  const casillero = tabla.getByRole('checkbox', { name: /^Pedir autorización para/ })
  await expect(casillero).toBeChecked()
  await expect(casillero).toBeDisabled()
})
