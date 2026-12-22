import type { Page } from '@playwright/test'
import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

const FUERA = { usuario: 'fuera-de-horario', sucursal: 'Centro' }
const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

async function abrirHorarioDe(page: Page, rol: string) {
  await enElMenu(page, 'Horarios').click()
  await page.getByRole('button', { name: `Cambiar el horario de ${rol}`, exact: true }).click()
  return page.getByRole('dialog')
}

test(
  'quien intenta entrar fuera de su horario no entra, y al administrador general le llega el aviso',
  { tag: ['@H-SIS-06', '@H-SIS-13'] },
  async ({ page, browser }) => {
    const otro = await browser.newContext()
    const afuera = await otro.newPage()
    await entrar(afuera, FUERA)
    await expect(afuera.getByText(/^No podés entrar en este horario/)).toBeVisible()
    await expect(afuera).toHaveURL(/\/entrar$/)
    await otro.close()

    await entrar(page, ROLES.sis)
    await page.getByRole('link', { name: /^Avisos: \d+ sin leer$/ }).click()
    const aviso = page.getByRole('row', { name: /Intento de entrar fuera de horario/ })
    await expect(aviso).toContainText('Fuera de Horario de Prueba intentó entrar')
    await aviso.getByRole('link').click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Fuera de Horario de Prueba' }),
    ).toBeVisible()
  },
)

test(
  'con el horario cambiado, a quien estaba adentro se le cierra la sesión y le dice por qué',
  { tag: '@H-SIS-06' },
  async ({ page, browser }) => {
    const otro = await browser.newContext()
    const buscador = await otro.newPage()
    await entrar(buscador, ROLES.bus)
    await expect(
      buscador.getByRole('heading', { level: 1, name: 'Consulta de stock' }),
    ).toBeVisible()

    // Una franja de un solo día, que no es ni hoy ni mañana: nunca está adentro.
    const otroDia = DIAS[(new Date().getDay() + 2) % 7] ?? 'Lunes'
    await entrar(page, ROLES.sis)
    const ventana = await abrirHorarioDe(page, 'Buscador')
    await ventana.getByRole('radio', { name: 'Solo en estas franjas' }).check()
    for (const dia of DIAS) {
      await ventana.getByRole('checkbox', { name: dia }).setChecked(dia === otroDia)
    }
    await ventana.getByRole('button', { name: 'Guardar el horario' }).click()
    await expect(page.getByText('Se guardó el horario. Rige desde ahora.')).toBeVisible()
    await expect(page.getByRole('row', { name: /^Buscador/ })).toContainText('de 08:00 a 18:00')

    await buscador.reload()
    await expect(
      buscador.getByText('Terminó tu horario de acceso: se cerró la sesión.'),
    ).toBeVisible()

    // Con «Cualquier horario» vuelve a entrar.
    const deNuevo = await abrirHorarioDe(page, 'Buscador')
    await deNuevo.getByRole('radio', { name: 'Cualquier horario' }).check()
    await deNuevo.getByRole('button', { name: 'Guardar el horario' }).click()
    await expect(page.getByRole('row', { name: /^Buscador/ })).toContainText('Cualquier horario')
    await entrar(buscador, ROLES.bus)
    await expect(
      buscador.getByRole('heading', { level: 1, name: 'Consulta de stock' }),
    ).toBeVisible()
    await otro.close()
  },
)

test('si ningún administrador general quedara libre de horario, pregunta antes y se puede no seguir', async ({
  page,
}) => {
  await entrar(page, ROLES.sis)
  const ventana = await abrirHorarioDe(page, 'Administrador')
  await ventana.getByRole('radio', { name: 'Solo en estas franjas' }).check()
  await ventana.getByRole('button', { name: 'Guardar el horario' }).click()
  await expect(ventana.getByText(/¿Lo guardás igual\?/)).toBeVisible()
  await expect(ventana.getByRole('button', { name: 'Sí, guardarlo igual' })).toBeVisible()
  await ventana.getByRole('button', { name: 'Cancelar' }).click()

  await page.reload()
  await expect(page.getByRole('row', { name: /^Administrador / })).toContainText(
    'Cualquier horario',
  )
})

test('elige a quién se le avisa el intento, y queda', { tag: '@H-SIS-06' }, async ({ page }) => {
  await entrar(page, ROLES.sis)
  await enElMenu(page, 'Horarios').click()
  await expect(page.getByText('Los administradores generales')).toBeVisible()
  await page.getByRole('button', { name: 'Cambiar a quién se avisa' }).click()
  const ventana = page.getByRole('dialog')
  await ventana.getByLabel('Buscar persona').fill('Supervisión')
  await ventana.getByRole('checkbox', { name: 'Supervisión de Prueba' }).check()
  await ventana.getByRole('button', { name: 'Guardar a quién se avisa' }).click()

  await expect(page.getByText('Se guardó a quién le llega el aviso.')).toBeVisible()
  await page.reload()
  await expect(
    page.getByRole('region', { name: 'A quién se le avisa un intento fuera de horario' }),
  ).toContainText('Supervisión de Prueba')
})
