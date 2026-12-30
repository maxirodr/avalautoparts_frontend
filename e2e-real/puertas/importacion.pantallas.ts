import type { Page } from '@playwright/test'
import type { Contexto } from '../../scripts/puerta/escenario.ts'
import type { Pantallas } from '../../scripts/puerta/pantalla.ts'
import { posicionesSubidas, ventasSinDescontar } from './importacion/datos.ts'

const ENTRADA = 'Importación'
const boton = (name: string) => (page: Page) => page.getByRole('button', { name, exact: true })
const ventana = (name: string) => (page: Page) => page.getByRole('dialog', { name })

/** La vista previa de una planilla recién subida, todavía sin confirmar. */
const vistaPrevia = async ({ mundo, unico }: Contexto) => {
  const { corrida } = await posicionesSubidas(mundo, unico)
  return `importacion/corridas/${corrida.uuid}`
}

/** La lista de ventas para resolver, con una venta de esta celda adentro. */
const ventasParaResolver = async ({ mundo, unico }: Contexto) => {
  await ventasSinDescontar(mundo, unico)
  return 'importacion/ventas'
}

/** Dónde se hace cada acción de Importación en el sistema, y con qué. */
export const pantallas: Pantallas = {
  'corridas-ver': {
    camino: async (contexto) => {
      await posicionesSubidas(contexto.mundo, contexto.unico)
      return 'importacion/corridas'
    },
    entrada: ENTRADA,
    pantallaEntera: true,
    control: (page) =>
      page.getByRole('table', { name: 'Corridas de importación' }).getByRole('link').first(),
    abre: (page) => page.getByRole('heading', { name: /^Vista previa/ }),
  },
  'corrida-subir': {
    camino: 'importacion',
    entrada: ENTRADA,
    pantallaEntera: true,
    control: boton('Subir y ver la vista previa'),
  },
  'corrida-confirmar': {
    camino: vistaPrevia,
    pantallaEntera: true,
    control: boton('Confirmar la importación'),
    abre: ventana('Confirmar la importación'),
  },
  'ventas-pendientes-ver': {
    camino: ventasParaResolver,
    pantallaEntera: true,
    control: (page) => page.getByRole('list', { name: 'Ventas sin descontar' }),
  },
  'venta-pendiente-resolver': {
    camino: ventasParaResolver,
    pantallaEntera: true,
    control: boton('No es ninguna'),
    abre: ventana('Descartar la venta'),
  },
  'rp-ver': {
    camino: 'importacion/rp',
    pantallaEntera: true,
    control: (page) => page.getByText('Mayor RP cargado'),
  },
  'rp-continuar': {
    camino: 'importacion/rp',
    pantallaEntera: true,
    control: (page) => page.getByLabel('El RP sigue desde'),
  },
}
