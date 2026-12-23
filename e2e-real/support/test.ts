import { test as base, expect, type Page } from '@playwright/test'

/**
 * Las respuestas 4xx esperadas (401 sin sesión, 422 de la regla) Chromium las anota como error, y
 * también los pedidos que corta el test cuando deja al celular sin señal.
 */
const RESPUESTA_4XX =
  /Failed to load resource: (the server responded with a status of 4\d\d|net::ERR_INTERNET_DISCONNECTED)/

/**
 * Cada test falla ante un error de consola, un error de la página o una respuesta 5xx
 * (plan de pruebas §4.5): un verde con la app rota por detrás no es verde.
 */
export const test = base.extend<{ guardia: undefined }>({
  guardia: [
    async ({ page }, use) => {
      const problemas: string[] = []
      page.on('console', (mensaje) => {
        if (mensaje.type() === 'error' && !RESPUESTA_4XX.test(mensaje.text())) {
          problemas.push(`consola: ${mensaje.text()}`)
        }
      })
      page.on('pageerror', (error) => problemas.push(`página: ${error.message}`))
      page.on('response', (respuesta) => {
        if (respuesta.status() >= 500) {
          problemas.push(`${String(respuesta.status())} en ${respuesta.url()}`)
        }
      })
      await use(undefined)
      expect(problemas, 'sin errores de consola, de página ni respuestas 5xx').toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

/** Marca la historia de docs/historias que recorre el test: así la cuenta la puerta. */
export const conHistoria = (id?: string) => (id === undefined ? {} : { tag: `@${id}` })

export function contrasenaE2e(): string {
  const contrasena = process.env.E2E_PASSWORD
  if (contrasena === undefined || contrasena === '') {
    throw new Error('Falta E2E_PASSWORD: lo pasa `npm run e2e:real`.')
  }
  return contrasena
}

/** Entra por la pantalla de entrar, como la persona: usuario, contraseña y sucursal. */
export async function entrar(
  page: Page,
  { usuario, sucursal, contrasena = contrasenaE2e() }: Credenciales,
): Promise<void> {
  await page.goto('./entrar')
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
  await page.getByLabel('Usuario').fill(usuario)
  await page.getByLabel('Contraseña').fill(contrasena)
  await page.getByLabel('Sucursal').selectOption({ label: sucursal })
  await page.getByRole('button', { name: 'Entrar' }).click()
}

interface Credenciales {
  usuario: string
  sucursal: string
  contrasena?: string
}

export async function cerrarSesion(page: Page, menu: string): Promise<void> {
  await page.getByRole('button', { name: menu }).click()
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
}

/** Una entrada del menú de arriba (el inicio repite algunas como accesos). */
export const enElMenu = (page: Page, entrada: string) =>
  page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: entrada, exact: true })
