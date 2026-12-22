import type { Page } from '@playwright/test'
import { abrirFicha } from '../support/personas'
import { ROLES } from '../support/roles'
import { enElMenu, entrar, expect, test } from '../support/test'

const VER_ACTIVIDAD = 'Consultar y exportar el registro de actividad'
const MARCAR_COMPLICADO = 'Marcar «caso complicado»'

/** Marca o desmarca el casillero de un permiso para un rol y guarda. */
async function cambiarPermiso(page: Page, permiso: string, rol: string): Promise<void> {
  await page.goto('./permisos')
  const casillero = page.getByRole('checkbox', { name: `${permiso} — ${rol}`, exact: true })
  const marcado = await casillero.isChecked()
  await casillero.click()
  await page.getByRole('button', { name: 'Guardar los cambios' }).click()
  await expect(page.getByText(/sin guardar$/)).toHaveCount(0)
  await page.reload()
  await expect(casillero).toBeChecked({ checked: !marcado })
}

test(
  'al desmarcar un permiso, la pantalla deja de mostrarse y el servidor la rechaza para ese rol',
  { tag: '@H-SIS-03' },
  async ({ page, browser }) => {
    const otroNavegador = await browser.newContext()
    const supervision = await otroNavegador.newPage()
    await entrar(supervision, ROLES.sup)
    await expect(enElMenu(supervision, 'Actividad')).toBeVisible()

    await entrar(page, ROLES.sis)
    await expect(page.getByRole('button', { name: 'Sistema de Prueba · Centro' })).toBeVisible()
    await cambiarPermiso(page, VER_ACTIVIDAD, 'Supervisión y dirección')

    await supervision.reload()
    await expect(enElMenu(supervision, 'Inicio')).toBeVisible()
    await expect(enElMenu(supervision, 'Actividad')).toHaveCount(0)
    await supervision.goto('./actividad')
    await expect(
      supervision.getByRole('heading', { name: 'No tenés permiso para ver esto' }),
    ).toBeVisible()

    await cambiarPermiso(page, VER_ACTIVIDAD, 'Supervisión y dirección')
    await supervision.reload()
    await expect(enElMenu(supervision, 'Actividad')).toBeVisible()
    await otroNavegador.close()
  },
)

test('crea un rol nuevo y aparece en la grilla', { tag: '@H-SIS-03' }, async ({ page }) => {
  await entrar(page, ROLES.sis)
  await enElMenu(page, 'Permisos').click()
  await page.getByRole('button', { name: 'Crear un rol nuevo' }).click()
  const ventana = page.getByRole('dialog')
  await ventana.getByLabel('Nombre del rol').fill('Tasador externo')
  await ventana.getByRole('button', { name: 'Crear el rol' }).click()
  await expect(ventana).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Opciones del rol Tasador externo' })).toBeVisible()
})

test(
  'pasa a otro rol cada permiso protegido de caso complicado por separado',
  { tag: '@H-SIS-08' },
  async ({ page }) => {
    await entrar(page, ROLES.sis)
    await expect(page.getByRole('button', { name: 'Sistema de Prueba · Centro' })).toBeVisible()
    await cambiarPermiso(page, MARCAR_COMPLICADO, 'Administración')
    await expect(
      page.getByRole('checkbox', {
        name: 'Levantar la marca de «caso complicado» — Administración',
        exact: true,
      }),
    ).not.toBeChecked()
    await cambiarPermiso(page, MARCAR_COMPLICADO, 'Administración')
  },
)

test('un rol fijo no se puede borrar y dice por qué', { tag: '@H-SIS-11' }, async ({ page }) => {
  await entrar(page, ROLES.sis)
  await enElMenu(page, 'Permisos').click()
  await page.getByRole('button', { name: 'Opciones del rol Administrador' }).click()
  const ventana = page.getByRole('dialog')
  await expect(ventana.getByText(/Es un rol fijo/)).toBeVisible()
  await expect(ventana.getByRole('button', { name: 'Borrar el rol' })).toHaveCount(0)
})

test(
  'un acceso que se le quita a una persona gana sobre lo que le da su rol',
  { tag: '@H-SIS-04' },
  async ({ page, browser }) => {
    await entrar(page, ROLES.sis)
    await expect(page.getByRole('button', { name: 'Sistema de Prueba · Centro' })).toBeVisible()
    await abrirFicha(page, 'Supervisión de Prueba')
    await page.getByRole('button', { name: 'Sumar o quitar un acceso' }).click()
    const ventana = page.getByRole('dialog')
    await ventana.getByRole('radio', { name: 'Quitarle un acceso que hoy tiene' }).check()
    await ventana.getByLabel('Acceso', { exact: true }).selectOption({ label: VER_ACTIVIDAD })
    await ventana.getByLabel('Motivo').fill('Lo mira otra persona')
    await ventana.getByRole('button', { name: 'Guardar el acceso' }).click()
    await expect(page.getByText(/Lo mira otra persona/)).toBeVisible()

    const otroNavegador = await browser.newContext()
    const supervision = await otroNavegador.newPage()
    await entrar(supervision, ROLES.sup)
    await expect(enElMenu(supervision, 'Inicio')).toBeVisible()
    await expect(enElMenu(supervision, 'Actividad')).toHaveCount(0)

    await page.getByRole('button', { name: `Deshacer: ${VER_ACTIVIDAD}` }).click()
    await expect(page.getByText('No tiene accesos puntuales')).toBeVisible()
    await otroNavegador.close()
  },
)
