import { randomUUID } from 'node:crypto'
import { expect, type Locator, type Page } from '@playwright/test'
import type { Contexto, NoSePuede } from './escenario.ts'
import { permisoDe, type AccionEsperada } from './esperado.ts'
import type { Celda, NoCuenta, Veredicto } from './veredicto.ts'

const ESPERA = 25_000
const SIN_PERMISO = 'No tenés permiso para ver esto'

/** Dónde se hace una acción y con qué, tal como lo busca una persona. */
export interface EnPantalla {
  /** La dirección, sin la barra inicial. A veces hay que armar antes el dato que muestra. */
  camino: string | ((contexto: Contexto) => Promise<string>)
  /** La entrada del menú principal que lleva ahí: quien no puede, no la ve. */
  entrada?: string
  /** Toda la pantalla es de la acción: a quien no puede le dice que no tiene permiso. */
  pantallaEntera?: boolean
  /** Lo que hay que tocar para llegar al control (un filtro, el menú de la persona). */
  antes?: (page: Page) => Locator
  /** Lo que usa la persona: un botón, un casillero, la lista que mira. */
  control: (page: Page) => Locator
  /** Lo que tiene que aparecer al tocarlo. Sin esto, alcanza con que se vea. */
  abre?: (page: Page) => Locator
  /** Lo que ve quien puede mirar y no tiene nada («vacio»): el mensaje que se lo dice. */
  vacia?: (page: Page) => Locator
  /** Por qué hoy no se puede ver un «si». Que no le aparezca a los demás se mira igual. */
  siNoSePuede?: string
  /** Se mira al correr: si el «si» no cuenta en esta entrega, por qué. Los demás se miran igual. */
  siNoCuenta?: (contexto: Contexto) => Promise<NoCuenta | null>
  /**
   * Usuarios que pueden hacer la llamada pero no tienen ninguna pantalla que la use, con la razón.
   * Queda «sin pantalla», y vale solo si su llamada directa de la misma acción pasó.
   */
  sinPantalla?: Readonly<Record<string, string>>
  /** Se ve sin haber entrado. */
  sinSesion?: boolean
}

export type Pantallas = Record<string, EnPantalla | NoSePuede | NoCuenta>

const mensaje = (error: unknown): string =>
  (error instanceof Error ? error.message : String(error))
    // eslint-disable-next-line no-control-regex -- los colores de consola que agrega Playwright
    .replaceAll(/\u001b\[\d+m/g, '')
    .slice(0, 300)
const falla = (detalle: string): Veredicto => ({ estado: 'falla', detalle })

/** Lo que se muestra mientras algo carga: «Cargando…», «Abriendo tu sesión…», «Leyendo la planilla…». */
const CARGANDO = /^(Cargando|.*…$)/

/** Espera a que la pantalla termine de cargar: antes de eso, "no se ve" no significa nada. */
async function asentada(page: Page): Promise<void> {
  // Sin esto, la pantalla que todavía no pidió nada pasa por cargada.
  await page.waitForLoadState('networkidle', { timeout: ESPERA })
  await expect(page.getByRole('heading').first()).toBeVisible({ timeout: ESPERA })
  await expect(page.getByRole('status').filter({ hasText: CARGANDO })).toHaveCount(0, {
    timeout: ESPERA,
  })
}

async function seVe(page: Page, { antes, control }: EnPantalla): Promise<boolean> {
  if (antes !== undefined) {
    const paso = antes(page).first()
    if (!(await paso.isVisible())) return false
    await paso.click()
    await asentada(page)
  }
  return control(page).first().isVisible()
}

async function tieneQueVerla(page: Page, definicion: EnPantalla): Promise<Veredicto> {
  const { entrada, antes, control, abre } = definicion
  if (entrada !== undefined) await expect(enElMenu(page, entrada)).toBeVisible({ timeout: ESPERA })
  if (antes !== undefined) await antes(page).first().click({ timeout: ESPERA })
  const elegido = control(page).first()
  await expect(elegido).toBeVisible({ timeout: ESPERA })
  if (abre !== undefined) {
    await elegido.click({ timeout: ESPERA })
    await expect(abre(page).first()).toBeVisible({ timeout: ESPERA })
  }
  return { estado: 'hizo', detalle: null }
}

async function noTieneQueVerla(page: Page, definicion: EnPantalla): Promise<Veredicto> {
  const { entrada, pantallaEntera } = definicion
  if (entrada !== undefined && (await enElMenu(page, entrada).count()) > 0) {
    return falla(`le aparece «${entrada}» en el menú`)
  }
  const afuera = await page.getByRole('heading', { name: 'Entrar' }).isVisible()
  if (!afuera && pantallaEntera === true && !(await page.getByText(SIN_PERMISO).isVisible())) {
    const muestra = (await page.getByRole('main').innerText()).replaceAll(/\s+/g, ' ').slice(0, 200)
    return falla(`yendo por la dirección, no le dice que no tiene permiso; muestra: «${muestra}»`)
  }
  return (await seVe(page, definicion))
    ? falla('le aparece en pantalla y no la puede usar')
    : { estado: 'rechazado', detalle: null }
}

/**
 * «vacio»: puede mirar, así que su entrada del menú está y el mensaje de que no hay nada se ve,
 * pero lo que se usa no le aparece.
 */
async function vaciaParaEl(page: Page, definicion: EnPantalla): Promise<Veredicto> {
  const { entrada, vacia } = definicion
  if (entrada !== undefined && (await enElMenu(page, entrada).count()) === 0) {
    return falla(`puede mirar y no le aparece «${entrada}» en el menú`)
  }
  if (vacia !== undefined) await expect(vacia(page).first()).toBeVisible({ timeout: ESPERA })
  return (await seVe(page, definicion))
    ? falla('tenía que verla vacía y le aparece con datos')
    : { estado: 'vacio', detalle: null }
}

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

/** Lo que muestra la pantalla, con el id sacado: es lo único que puede cambiar entre las dos. */
const loQueMuestra = async (page: Page, id: string): Promise<string> =>
  (await page.getByRole('main').innerText()).replaceAll(id, '<id>')

/**
 * Lo ajeno pedido por su dirección: no tiene que verse el control y la pantalla tiene que ser la
 * misma que con un id que no existe, que se abre en la misma celda.
 */
async function comoInexistente(
  page: Page,
  definicion: EnPantalla,
  camino: string,
): Promise<Veredicto> {
  const id = UUID.exec(camino)?.[0]
  if (id === undefined) return falla(`la dirección ${camino} no lleva el id de lo ajeno`)
  const ajeno = await loQueMuestra(page, id)
  if (await seVe(page, definicion)) return falla('le aparece lo ajeno en pantalla')
  const otro = randomUUID()
  await page.goto(`./${camino.replace(id, otro)}`)
  await asentada(page)
  const inexistente = await loQueMuestra(page, otro)
  return ajeno === inexistente
    ? { estado: 'oculto', detalle: null }
    : falla(
        `no se ve igual que un id que no existe: «${ajeno.slice(0, 120)}» contra «${inexistente.slice(0, 120)}»`,
      )
}

const enElMenu = (page: Page, entrada: string): Locator =>
  page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: entrada, exact: true })

/** Una acción mirada en el navegador, con la sesión de ese usuario. Nunca tira. */
export async function correrPantalla(
  accion: AccionEsperada,
  contexto: Contexto,
  definicion: Pantallas[string] | undefined,
  page: Page,
): Promise<Celda> {
  const esperado = permisoDe(accion, contexto.usuario)
  const celda = (veredicto: Veredicto): Celda => ({
    accion: accion.id,
    usuario: contexto.usuario,
    esperado,
    ...veredicto,
  })
  if (esperado === 'sin definir') {
    return celda({ estado: 'sin definir', detalle: accion.nota ?? 'falta que lo definan' })
  }
  if (definicion !== undefined && 'noCuenta' in definicion) {
    return celda({ estado: definicion.noCuenta, detalle: definicion.porque })
  }
  if (definicion === undefined || 'sinProbar' in definicion) {
    const detalle = definicion?.sinProbar ?? 'falta decir en qué pantalla se hace'
    return celda({ estado: 'sin probar', detalle })
  }
  const sinPantalla = definicion.sinPantalla?.[contexto.usuario]
  if (esperado === 'si' && sinPantalla !== undefined) {
    return celda({ estado: 'sin pantalla', detalle: sinPantalla })
  }
  if (esperado === 'si' && definicion.siNoSePuede !== undefined) {
    return celda({ estado: 'sin probar', detalle: definicion.siNoSePuede })
  }
  const noCuenta = esperado === 'si' ? await definicion.siNoCuenta?.(contexto) : null
  if (noCuenta !== null && noCuenta !== undefined) {
    return celda({ estado: noCuenta.noCuenta, detalle: noCuenta.porque })
  }
  let camino: string
  try {
    camino =
      typeof definicion.camino === 'string' ? definicion.camino : await definicion.camino(contexto)
  } catch (error) {
    return celda({ estado: 'sin probar', detalle: `no se pudo preparar: ${mensaje(error)}` })
  }
  try {
    await page.goto(`./${camino}`)
    await asentada(page)
    // «regla»: tiene el permiso, así que la pantalla se le ofrece; la regla la frena el sistema.
    if (['si', 'regla', 'propio'].includes(esperado)) {
      return celda(await tieneQueVerla(page, definicion))
    }
    if (esperado === 'oculto') return celda(await comoInexistente(page, definicion, camino))
    if (esperado === 'vacio') return celda(await vaciaParaEl(page, definicion))
    return celda(await noTieneQueVerla(page, definicion))
  } catch (error) {
    return celda(falla(`en ${camino}: ${mensaje(error)}`))
  }
}
