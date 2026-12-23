import type { Page } from '@playwright/test'
import type { Contexto } from '../../../../scripts/puerta/escenario.ts'
import type { Pantallas } from '../../../../scripts/puerta/pantalla.ts'
import { tramiteArmado } from '../datos.ts'
import { bajaPorDefinir } from '../seguimiento.ts'
import { compra, enStock, perdida } from '../obleas.ts'
import { boton, titulo, ventana } from './ficha.ts'

const tabla = (name: string) => (page: Page) => page.getByRole('table', { name })
const grupo = (name: string) => (page: Page) => page.getByRole('group', { name })

const BANDEJA = { camino: 'tramites', entrada: 'Trámites', pantallaEntera: true }
const OBLEAS = { camino: 'obleas', entrada: 'Obleas', pantallaEntera: true }
/** Lo que se hace en una pantalla que también mira quien solo lee: a quien no puede le falta el control. */
const EN_OBLEAS = { camino: 'obleas' }

/** Arma lo que la pantalla tiene que mostrar y devuelve dónde mirarlo. */
const conDatos =
  (armar: (contexto: Contexto) => Promise<unknown>, camino: string) =>
  async (contexto: Contexto) => {
    await armar(contexto)
    return camino
  }

export const pantallasDeListados: Pantallas = {
  'bandeja-ver': {
    ...BANDEJA,
    camino: conDatos(({ mundo }) => tramiteArmado(mundo), 'tramites'),
    control: titulo('Bajas en trámite'),
  },
  'bandeja-totales': { ...BANDEJA, control: grupo('La planilla') },
  'fechas-fin-listado': {
    camino: 'tramites',
    control: boton('Subir el listado del día'),
    abre: ventana('Subir el listado del día'),
  },
  'reiterativos-ver': {
    camino: 'tramites/reiterativos',
    pantallaEntera: true,
    control: titulo('Reiterativos'),
  },
  'por-definir-ver': {
    camino: 'tramites/por-definir',
    pantallaEntera: true,
    control: titulo('Tipo de baja por definir'),
  },
  'por-definir-elegir': {
    camino: conDatos(({ mundo }) => bajaPorDefinir(mundo), 'tramites/por-definir'),
    control: boton(/^Elegir el tipo de baja de /),
    abre: ventana(/^Tipo de baja de /),
  },
  'pedido-urgente': {
    camino: 'tramites/pedir-urgente',
    entrada: 'Pedir urgente',
    pantallaEntera: true,
    control: boton('Pedir urgente'),
  },
  'catalogo-ver': {
    camino: 'catalogo-de-piezas',
    entrada: 'Catálogo',
    pantallaEntera: true,
    control: tabla('Catálogo de piezas'),
  },
  'catalogo-marcar-pedidas': {
    camino: 'catalogo-de-piezas',
    control: boton('Empezar a pedirlas'),
  },
  'obleas-ver': {
    ...OBLEAS,
    control: (page) => page.getByRole('region', { name: 'Obleas por número' }),
  },
  'obleas-resumen': { ...OBLEAS, control: tabla('Obleas por tipo') },
  // Supervisión entra al stock de obleas, pero las compras no le aparecen (DN-49).
  'obleas-compras-ver': {
    ...EN_OBLEAS,
    control: (page) => page.getByRole('region', { name: 'Compras al ente' }),
  },
  'obleas-compra-registrar': {
    ...EN_OBLEAS,
    control: boton('Registrar una compra al ente'),
    abre: ventana('Registrar una compra al ente'),
  },
  'obleas-llegada-registrar': {
    ...EN_OBLEAS,
    camino: conDatos(({ mundo }) => compra(mundo), 'obleas'),
    control: boton(/^Llegaron obleas de la compra/),
    abre: ventana('Llegaron obleas'),
  },
  'oblea-perdida': {
    ...EN_OBLEAS,
    camino: conDatos(({ mundo }) => enStock(mundo), 'obleas'),
    control: boton(/^Perdida o dañada: /),
    abre: ventana(/perdida o dañada$/),
  },
  'oblea-denuncia': {
    ...EN_OBLEAS,
    camino: conDatos(async ({ mundo }) => perdida(mundo), 'obleas?estado=dada_de_baja'),
    control: boton(/^Adjuntar la denuncia: /),
    abre: ventana(/^Denuncia de la oblea /),
  },
  'obleas-para-pegar': {
    camino: 'obleas/para-pegar',
    pantallaEntera: true,
    control: titulo('Obleas para pegar'),
  },
}
