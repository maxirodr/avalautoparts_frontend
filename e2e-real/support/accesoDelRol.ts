import type { RolDePrueba } from './roles'
import { cerrarSesion, entrar, expect, test } from './test'

interface LoQueVe {
  /** Las entradas exactas de su menú: ni una más. */
  menu: string[]
  /** Pantallas que, aun yendo por la dirección, le dicen que no tiene permiso. */
  sinPermiso: string[]
}

/** Lo de sistema, que la mayoría de los roles no ve ni yendo por la dirección. */
export const SIN_PERMISO = [
  'usuarios',
  'usuarios/avisos-por-correo',
  'permisos',
  'actividad',
  'textos-de-los-avisos',
]

/** Lo que todo rol tiene que cumplir: entra, ve su menú y nada más, cuida su cuenta y sale. */
export function probarAccesoDelRol(rol: RolDePrueba, { menu, sinPermiso }: LoQueVe): void {
  const quien = `${rol.nombre} · ${rol.sucursal}`

  test(`${rol.usuario} entra, ve solo su menú y al salir la sesión queda cerrada`, async ({
    page,
  }) => {
    await entrar(page, rol)
    await expect(page.getByRole('button', { name: quien })).toBeVisible()
    const principal = page.getByRole('navigation', { name: 'Principal' })
    await expect(principal.getByRole('link')).toHaveText(menu)

    await cerrarSesion(page, quien)
    // La sesión se cerró en el servidor: recargar no la recupera.
    await page.goto('./')
    await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
  })

  test(`${rol.usuario} abre su bandeja y elige recibir los avisos por correo`, async ({ page }) => {
    await entrar(page, rol)
    await page.getByRole('link', { name: /^Avisos/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Avisos' })).toBeVisible()

    await page.goto('./mi-cuenta')
    const correo = page.getByRole('checkbox', { name: 'Recibir mis avisos también por correo' })
    await expect(correo).toBeEnabled()
    await expect(correo).not.toBeChecked()
    await correo.click()
    await expect(page.getByText('Vas a recibir tus avisos también por correo.')).toBeVisible()
    await page.reload()
    await expect(correo).toBeChecked()
  })

  if (sinPermiso.length > 0) {
    test(`${rol.usuario} no llega por la dirección a lo que no le toca`, async ({ page }) => {
      await entrar(page, rol)
      await expect(page.getByRole('button', { name: quien })).toBeVisible()
      for (const ruta of sinPermiso) {
        await page.goto(`./${ruta}`)
        await expect(
          page.getByRole('heading', { name: 'No tenés permiso para ver esto' }),
        ).toBeVisible()
      }
    })
  }
}
