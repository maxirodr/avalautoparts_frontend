import type { Page } from '@playwright/test'
import { z } from 'zod'
import { datos } from '../../../../scripts/puerta/cliente.ts'
import type { Contexto } from '../../../../scripts/puerta/escenario.ts'
import type { EnPantalla } from '../../../../scripts/puerta/pantalla.ts'
import { administracion, casoNuevo, trasladoPedido } from '../datos.ts'

export const boton = (name: string | RegExp) => (page: Page) =>
  page.getByRole('button', { name, exact: typeof name === 'string' })
export const enlace = (name: string | RegExp) => (page: Page) =>
  page.getByRole('link', { name, exact: typeof name === 'string' })
export const ventana = (name: string | RegExp) => (page: Page) => page.getByRole('dialog', { name })
export const titulo = (name: string | RegExp) => (page: Page) =>
  page.getByRole('heading', { level: 1, name })

/** La ficha de un caso nuevo de la celda, en la solapa que se pida. */
export const fichaDe =
  (solapa = '', preparar?: (contexto: Contexto, caso: string) => Promise<unknown>) =>
  async (contexto: Contexto): Promise<string> => {
    const caso = await casoNuevo(contexto.mundo, contexto.unico)
    if (preparar !== undefined) await preparar(contexto, caso)
    return `casos/${caso}${solapa === '' ? '' : `/${solapa}`}`
  }

/** Lo que se hace sobre la ficha: la ficha abierta a quien no puede le dice que no tiene permiso. */
export const enLaFicha = (
  control: EnPantalla['control'],
  abre?: EnPantalla['abre'],
  solapa = '',
  preparar?: (contexto: Contexto, caso: string) => Promise<unknown>,
): EnPantalla => ({
  camino: fichaDe(solapa, preparar),
  control,
  ...(abre === undefined ? {} : { abre }),
})

/** Prepara algo como Administración y corta si no salió. */
export async function comoAdministracion(
  { mundo }: Contexto,
  hacer: (
    admin: Awaited<ReturnType<typeof administracion>>,
  ) => ReturnType<Awaited<ReturnType<typeof administracion>>['get']>,
): Promise<void> {
  datos(await hacer(await administracion(mundo)), z.unknown())
}

export const conTraslado = async ({ mundo }: Contexto, caso: string) => trasladoPedido(mundo, caso)
