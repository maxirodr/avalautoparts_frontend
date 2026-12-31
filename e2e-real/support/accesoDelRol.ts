import type { RolDePrueba } from './roles'
import { cerrarSesion, conHistoria, entrar, expect, test } from './test'

interface LoQueVe {
  /** El título de la pantalla en la que abre el sistema. */
  abre: string
  /** Los accesos de su inicio: solo los que ya tienen pantalla. */
  accesos: string[]
  /** Las entradas exactas de su menú: ni una más. */
  menu: string[]
  /** Pantallas que, aun yendo por la dirección, le dicen que no tiene permiso. */
  sinPermiso: string[]
  /** Las historias que recorren: entrar en su pantalla y no llegar a lo que no le toca. */
  historias?: { entra?: string; noLlega?: string }
}

/** Lo de sistema, que la mayoría de los roles no ve ni yendo por la dirección. */
export const SIN_PERMISO = [
  'usuarios',
  'usuarios/avisos-por-correo',
  'permisos',
  'horarios-de-acceso',
  'actividad',
  'textos-de-los-avisos',
  'parametros',
]

const PREDIO_Y_STOCK = [
  'recepcion',
  'cambiar-de-lugar',
  'predio',
  'predio/zonas',
  'recepciones',
  'stock',
  'stock/piezas-sugeridas',
  'stock/depositos',
  'stock/deposito',
  'stock/movimientos',
  'stock/faltantes',
  'stock/compactacion',
  'stock/equivalencias',
] as const

/** Las pantallas de Predio y Stock, menos las que ese rol sí usa. */
export const predioYStockSalvo = (...propias: (typeof PREDIO_Y_STOCK)[number][]): string[] =>
  PREDIO_Y_STOCK.filter((ruta) => !propias.includes(ruta))

const ORDENES = [
  'ordenes',
  'ordenes/trabajo',
  'ordenes/consultas',
  'ordenes/pedido',
  'ordenes/movimientos',
  'ordenes/mas-desarmados',
] as const

/** Las pantallas de las órdenes de desarme, menos las que ese rol sí usa. */
export const ordenesSalvo = (...propias: (typeof ORDENES)[number][]): string[] =>
  ORDENES.filter((ruta) => !propias.includes(ruta))

/** Las bajas y las obleas: son de administración, y supervisión las mira. */
export const SIN_TRAMITES = ['tramites', 'tramites/por-definir', 'obleas', 'catalogo-de-piezas']

/** Lo que todo rol tiene que cumplir: entra, ve su menú y nada más, cuida su cuenta y sale. */
const SOLO_ADENTRO = 'Tus avisos te llegan solo dentro del sistema.'

export function probarAccesoDelRol(
  rol: RolDePrueba,
  { abre, accesos, menu, sinPermiso, historias = {} }: LoQueVe,
): void {
  const quien = `${rol.nombre} · ${rol.sucursal}`

  test(
    `${rol.usuario} entra, ve solo su menú y al salir la sesión queda cerrada`,
    conHistoria(historias.entra),
    async ({ page }) => {
      await entrar(page, rol)
      await expect(page.getByRole('button', { name: quien })).toBeVisible()
      const principal = page.getByRole('navigation', { name: 'Principal' })
      await expect(principal.getByRole('link')).toHaveText(menu)
      await expect(page.getByRole('heading', { level: 1, name: abre })).toBeVisible()
      await principal.getByRole('link', { name: 'Inicio' }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Mi día' })).toBeVisible()
      await expect(
        page.getByRole('navigation', { name: 'Lo que hago todo el día' }).getByRole('link'),
      ).toHaveText(accesos)

      await cerrarSesion(page, quien)
      // La sesión se cerró en el servidor: recargar no la recupera.
      await page.goto('./')
      await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
    },
  )

  test(
    `${rol.usuario} abre su bandeja y elige recibir los avisos por correo`,
    conHistoria('H-SIS-14'),
    async ({ page }) => {
      await entrar(page, rol)
      await page.getByRole('link', { name: /^Avisos(: \d+ sin leer)?$/ }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Avisos' })).toBeVisible()

      await page.goto('./mi-cuenta')
      const correo = page.getByRole('checkbox', { name: 'Recibir mis avisos también por correo' })
      await expect(correo).toBeEnabled()
      // Quien administra los avisos pudo habérselo cambiado en otra prueba de la misma base.
      if (await correo.isChecked()) {
        await correo.click()
        await expect(page.getByText(SOLO_ADENTRO)).toBeVisible()
      }
      await correo.click()
      await expect(page.getByText('Vas a recibir tus avisos también por correo.')).toBeVisible()
      await page.reload()
      await expect(correo).toBeChecked()
    },
  )

  test(`${rol.usuario} ve la bandeja de autorizaciones, sin pedidos todavía`, async ({ page }) => {
    await entrar(page, rol)
    await page.getByRole('button', { name: quien }).click()
    await page.getByRole('link', { name: 'Autorizaciones' }).click()
    await expect(page.getByText('Ningún pedido espera tu respuesta')).toBeVisible()
    await page.getByRole('button', { name: 'Lo que pediste' }).click()
    await expect(page.getByText('No pediste ninguna autorización')).toBeVisible()
  })

  if (sinPermiso.length > 0) {
    test(
      `${rol.usuario} no llega por la dirección a lo que no le toca`,
      conHistoria(historias.noLlega),
      async ({ page }) => {
        await entrar(page, rol)
        await expect(page.getByRole('button', { name: quien })).toBeVisible()
        for (const ruta of sinPermiso) {
          await page.goto(`./${ruta}`)
          await expect(
            page.getByRole('heading', { name: 'No tenés permiso para ver esto' }),
          ).toBeVisible()
        }
      },
    )
  }
}
