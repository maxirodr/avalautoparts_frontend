import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

test.beforeEach(async ({ page }) => {
  await entrar(page, ROLES.adm)
})

test(
  'compra obleas, carga la serie que llegó y registra una rota con su denuncia',
  { tag: ['@H-ADM-16', '@H-ADM-17'] },
  async ({ page }) => {
    await enElMenu(page, 'Obleas').click()
    await page.getByRole('button', { name: 'Registrar una compra al ente' }).click()
    const compra = page.getByRole('dialog')
    await compra.getByLabel('Tipo de oblea').selectOption({ label: 'Definitivas' })
    await compra.getByLabel('Cuántas').fill('3')
    await compra.getByLabel('Fecha de la compra').fill('2026-01-05')
    await compra.getByRole('button', { name: 'Registrar la compra' }).click()
    await expect(compra).toHaveCount(0)
    await expect(page.getByText('3 todavía sin llegar')).toBeVisible()

    await page.getByRole('button', { name: /^Llegaron obleas/ }).click()
    await page.getByLabel('Qué día llegaron').fill('2026-01-10')
    await page.getByLabel('Desde').fill('AB90000001')
    await page.getByLabel('Hasta').fill('AB90000003')
    await page.getByRole('button', { name: 'Cargar las obleas' }).click()
    await expect(page.getByText('llegaron todas')).toBeVisible()
    await expect(page.getByText('AB90000003')).toBeVisible()

    await page.getByRole('button', { name: 'Perdida o dañada: AB90000002' }).click()
    await page.getByLabel('Qué pasó').fill('Se rompió en la prueba')
    await page.getByRole('button', { name: 'Registrar', exact: true }).click()
    await expect(page.getByText('AB90000002')).toHaveCount(0)

    await page.getByLabel('Estado').selectOption({ label: 'Dadas de baja' })
    await page.getByRole('button', { name: 'Adjuntar la denuncia: AB90000002' }).click()
    await page.getByLabel('Archivo').setInputFiles({
      name: 'denuncia.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n'),
    })
    await page.getByRole('button', { name: 'Subir', exact: true }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.getByLabel('Estado').selectOption({ label: 'Denunciadas' })
    await expect(page.getByText('AB90000002')).toBeVisible()
  },
)

test(
  'empieza y deja de pedir una pieza del catálogo, y queda dicho desde cuándo',
  { tag: '@H-ADM-23' },
  async ({ page }) => {
    await enElMenu(page, 'Catálogo').click()
    await page.getByLabel('Cuáles').selectOption({ label: 'Las que no se piden' })
    await page
      .getByRole('table', { name: 'Catálogo de piezas' })
      .getByRole('checkbox')
      .first()
      .check()
    await page.getByRole('button', { name: 'Empezar a pedirlas' }).click()
    await expect(page.getByRole('status')).toBeVisible()
    await page.getByLabel('Cuáles').selectOption({ label: 'Las que se piden' })
    const primera = page
      .getByRole('table', { name: 'Catálogo de piezas' })
      .getByRole('checkbox')
      .first()
    await primera.check()
    await page.getByLabel('Desde qué día').fill('2030-01-01')
    await page.getByRole('button', { name: 'Dejar de pedirlas' }).click()
    await page.getByLabel('Cuáles').selectOption({ label: 'Con un cambio programado' })
    await expect(page.getByText('Se deja de pedir el 01/01/2030')).toBeVisible()
  },
)
