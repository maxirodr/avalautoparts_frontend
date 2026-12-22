import type { Page } from '@playwright/test'
import type { Contexto } from '../../scripts/puerta/escenario.ts'
import type { EnPantalla, Pantallas } from '../../scripts/puerta/pantalla.ts'
import { crearSector, crearZona } from './predio/configuracion.ts'
import { casoNuevo, recibido, sectores } from './predio/datos.ts'

const boton = (name: string | RegExp) => (page: Page) =>
  page.getByRole('button', { name, exact: typeof name === 'string' })
const ventana = (page: Page) => page.getByRole('dialog')

const RECEPCION: EnPantalla = {
  camino: 'recepcion',
  entrada: 'Recepción',
  pantallaEntera: true,
  control: (page) => page.getByLabel('Patente del vehículo que llega'),
}
const CAMBIO: EnPantalla = {
  camino: 'cambiar-de-lugar',
  entrada: 'Cambiar de lugar',
  pantallaEntera: true,
  control: (page) => page.getByLabel('RP o patente del vehículo'),
}
const OCUPACION: EnPantalla = {
  camino: 'predio',
  entrada: 'Predio',
  pantallaEntera: true,
  control: (page) => page.getByRole('heading', { name: 'El predio hoy' }),
}

/** Quien recibe elige el lugar en la recepción; quien mueve, al cambiar de lugar; quien planifica, en la ocupación. */
const DONDE_ELIGE: Record<string, string> = {
  deposito: 'cambiar-de-lugar',
  supervision: 'predio',
  'solo-lectura': 'predio',
}

/** Zonas y sectores, parado en una ubicación nueva con su zona. */
const enUnaZona = (control: EnPantalla['control'], abre?: EnPantalla['abre']): EnPantalla => ({
  camino: async ({ mundo, unico }: Contexto) => {
    const { ubicacion } = await crearZona(mundo, unico)
    return `predio/zonas?ubicacion=${ubicacion}`
  },
  entrada: 'Zonas y sectores',
  pantallaEntera: true,
  control,
  ...(abre === undefined ? {} : { abre }),
})

const ZONAS = { camino: 'predio/zonas', entrada: 'Zonas y sectores', pantallaEntera: true }

/** Dónde se hace cada acción de Predio en el sistema, y con qué. */
export const pantallas: Pantallas = {
  'vehiculo-buscar': CAMBIO,
  'vehiculo-piezas': RECEPCION,
  // Al que recibe un 08 no se le ofrece ninguna pieza para marcar.
  'vehiculo-piezas-08': {
    camino: 'recepcion',
    control: (page) => page.getByRole('region', { name: 'Piezas del vehículo' }),
  },
  'recepcion-recibir': RECEPCION,
  'recepcion-no-apto': RECEPCION,
  'recepcion-08': RECEPCION,
  'recepcion-fotos': RECEPCION,
  'vehiculo-por-identificar': RECEPCION,
  'vehiculo-mover': CAMBIO,
  'lugares-libres': {
    camino: ({ usuario }) => Promise.resolve(DONDE_ELIGE[usuario] ?? 'recepcion'),
    control: (page) =>
      page
        .getByLabel('Patente del vehículo que llega')
        .or(page.getByLabel('RP o patente del vehículo'))
        .or(page.getByRole('heading', { name: 'El predio hoy' })),
  },
  'ocupacion-ver': OCUPACION,
  'sector-vehiculos-ver': {
    ...OCUPACION,
    camino: async ({ mundo }) => {
      await sectores(mundo)
      return 'predio'
    },
    control: boton(/^PU-1/),
    abre: ventana,
  },
  'recepciones-del-dia': {
    camino: async ({ mundo, unico }) => {
      await recibido(mundo, await casoNuevo(mundo, unico))
      return 'recepciones'
    },
    entrada: 'Recepciones del día',
    control: (page) => page.getByRole('table', { name: 'Recepciones' }),
  },
  'ubicaciones-ver': { ...ZONAS, control: (page) => page.getByLabel('Ubicación') },
  'ubicacion-crear': { ...ZONAS, control: boton('Nueva ubicación'), abre: ventana },
  'ubicacion-editar': { ...ZONAS, control: boton('Editar la ubicación'), abre: ventana },
  'zonas-ver': enUnaZona((page) => page.getByRole('region', { name: /^Zona A/ })),
  'zona-crear': enUnaZona(boton('Agregar zona'), ventana),
  'zona-editar': enUnaZona(boton('Editar la zona A'), ventana),
  'sector-crear': enUnaZona(boton('Agregar sector'), ventana),
  'sector-editar': {
    ...enUnaZona(boton(/^A-1/), ventana),
    camino: async ({ mundo, unico }: Contexto) => {
      const { ubicacion } = await crearSector(mundo, unico)
      return `predio/zonas?ubicacion=${ubicacion}`
    },
  },
}
