import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium, expect, type Browser, type Page } from '@playwright/test'
import type { RunnerConfig } from '../e2e-real/config.ts'
import type { Contexto } from './escenario.ts'
import type { AccionEsperada } from './esperado.ts'
import { correrPantalla, type Pantallas } from './pantalla.ts'
import { SUCURSAL } from './usuarios.ts'
import type { Celda } from './veredicto.ts'

const ENTRAR = 'login'
const ESPERA = 45_000

/** Entra escribiendo, como la persona. Devuelve si quedó adentro. */
async function entrar(page: Page, usuario: string, password: string): Promise<boolean> {
  await page.goto('./entrar')
  await page.getByLabel('Usuario').fill(usuario, { timeout: ESPERA })
  await page.getByLabel('Contraseña').fill(password)
  await page.getByLabel('Sucursal').selectOption({ label: SUCURSAL[usuario] ?? 'Centro' })
  await page.getByRole('button', { name: 'Entrar' }).click()
  const adentro = page.locator('.user-menu__toggle')
  await expect(adentro.or(page.getByRole('alert')).first()).toBeVisible({ timeout: ESPERA })
  return adentro.isVisible()
}

/** Las pantallas de un usuario en un navegador de verdad, con su sesión de principio a fin. */
export class Navegador {
  readonly #config: RunnerConfig
  readonly #browser: Browser

  private constructor(config: RunnerConfig, browser: Browser) {
    this.#config = config
    this.#browser = browser
  }

  static async abrir(config: RunnerConfig): Promise<Navegador> {
    return new Navegador(config, await chromium.launch())
  }

  cerrar(): Promise<void> {
    return this.#browser.close()
  }

  async #pagina(): Promise<Page> {
    const contexto = await this.#browser.newContext({
      baseURL: this.#config.appUrl,
      locale: 'es-AR',
      viewport: { width: 1280, height: 900 },
    })
    return contexto.newPage()
  }

  async recorrer(
    acciones: AccionEsperada[],
    pantallas: Pantallas,
    contextoDe: (i: number) => Promise<Contexto>,
    anotar: (celda: Celda) => void,
  ): Promise<void> {
    const [primera] = acciones
    if (primera === undefined) return
    const { usuario, conSesion } = await contextoDe(0)
    const propia = await this.#pagina()
    const deAfuera = await this.#pagina()
    // Un reintento: si tampoco entra, sus pantallas quedan sin probar y sigue el próximo usuario.
    const password = this.#config.password
    const adentro = await entrar(propia, usuario, password)
      .catch(() => entrar(propia, usuario, password))
      .catch(() => false)
    for (const [i, accion] of acciones.entries()) {
      const contexto = await contextoDe(i)
      if (accion.id === ENTRAR) {
        anotar(this.#celdaDeEntrar(accion, usuario, adentro))
        continue
      }
      const definicion = pantallas[accion.id]
      const publica = definicion !== undefined && 'camino' in definicion && definicion.sinSesion
      const page = publica === true ? deAfuera : propia
      const celda =
        adentro === conSesion
          ? await correrPantalla(accion, contexto, definicion, page)
          : this.#sinEntrar(accion, usuario)
      if (celda.estado === 'falla') await this.#foto(page, `${usuario}-${accion.id}`)
      anotar(celda)
    }
    await propia.context().close()
    await deAfuera.context().close()
  }

  #celdaDeEntrar(accion: AccionEsperada, usuario: string, adentro: boolean): Celda {
    const esperado = accion.puede[usuario] ?? 'sin definir'
    const base = { accion: accion.id, usuario, esperado }
    if (adentro === (esperado === 'si')) {
      return { ...base, estado: adentro ? 'hizo' : 'rechazado', detalle: null }
    }
    return { ...base, estado: 'falla', detalle: adentro ? 'entró' : 'no lo dejó entrar' }
  }

  #sinEntrar(accion: AccionEsperada, usuario: string): Celda {
    const esperado = accion.puede[usuario] ?? 'sin definir'
    const detalle = 'no pudo entrar por la pantalla'
    return { accion: accion.id, usuario, esperado, estado: 'sin probar', detalle }
  }

  async #foto(page: Page, nombre: string): Promise<void> {
    const carpeta = resolve(this.#config.workDir, 'fotos')
    mkdirSync(carpeta, { recursive: true })
    await page.screenshot({ path: resolve(carpeta, `${nombre}.png`) }).catch(() => null)
  }
}
