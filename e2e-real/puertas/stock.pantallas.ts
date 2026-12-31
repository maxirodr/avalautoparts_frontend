import type { Page } from '@playwright/test'
import { z } from 'zod'
import type { Contexto } from '../../scripts/puerta/escenario.ts'
import type { EnPantalla, Pantallas } from '../../scripts/puerta/pantalla.ts'
import { como } from './predio/datos.ts'
import { piezaSugerida, RP_EN_STOCK } from './stock/datos.ts'
import { crearEstanteria } from './stock/depositos.ts'

const boton = (name: string | RegExp) => (page: Page) =>
  page.getByRole('button', { name, exact: typeof name === 'string' })
const ventana = (page: Page) => page.getByRole('dialog')

/** Las piezas sugeridas de un vehículo recién recibido. Quien solo las mira entra sin los botones. */
const confirmar = (control: EnPantalla['control'], antes?: EnPantalla['antes']): EnPantalla => ({
  camino: async ({ mundo, unico }: Contexto) => {
    const { caso } = await piezaSugerida(mundo, unico)
    return `stock/piezas-sugeridas/${caso.uuid}`
  },
  control,
  ...(antes === undefined ? {} : { antes }),
})

const DEPOSITOS = { camino: 'stock/depositos', entrada: 'Estanterías' }

/** Dónde se hace cada acción de Stock en el sistema, y con qué. */
export const pantallas: Pantallas = {
  'mostrador-buscar': {
    camino: 'stock',
    entrada: 'Stock',
    pantallaEntera: true,
    control: (page) => page.getByRole('heading', { name: 'Consulta de stock' }),
  },
  'pieza-ficha': {
    camino: async ({ mundo }) => {
      const [pieza] = await como(
        mundo,
        'vendedor',
        (c) => c.get(`/stock/mostrador?rp=${RP_EN_STOCK}`),
        z.array(z.object({ uuid: z.string() })),
      )
      if (pieza === undefined) throw new Error(`El RP ${RP_EN_STOCK} no tiene piezas.`)
      return `stock/piezas/${pieza.uuid}`
    },
    pantallaEntera: true,
    control: (page) => page.getByRole('region', { name: 'Datos de la pieza' }),
  },
  'sugeridas-ver': {
    camino: async ({ mundo, unico }) => {
      await piezaSugerida(mundo, unico)
      return 'stock/piezas-sugeridas'
    },
    entrada: 'Piezas sugeridas',
    pantallaEntera: true,
    control: (page) => page.getByRole('list', { name: 'Vehículos' }),
  },
  'sugeridas-confirmar': confirmar(boton('Está')),
  // La foto se saca en la misma tanda, al lado de la pieza que está.
  'pieza-foto': confirmar((page) => page.getByLabel('Sacar foto'), boton('Está')),
  'depositos-ver': {
    ...DEPOSITOS,
    camino: async ({ mundo, unico }) => {
      await crearEstanteria(mundo, `E${unico}`.slice(0, 40))
      return 'stock/depositos'
    },
    control: (page) => page.getByRole('table', { name: /^Estanterías de/ }),
  },
  // Quien solo mira los depósitos entra a la misma pantalla, sin estos botones.
  'estanteria-crear': {
    camino: async ({ mundo, unico }) => {
      await crearEstanteria(mundo, `E${unico}`.slice(0, 40))
      return 'stock/depositos'
    },
    control: boton(/^Agregar estantería en/),
    abre: ventana,
  },
  'estanteria-editar': {
    camino: async ({ mundo, unico }) => {
      await crearEstanteria(mundo, `E${unico}`.slice(0, 40))
      return 'stock/depositos'
    },
    control: boton(new RegExp(`^Editar E`)),
    abre: ventana,
  },
}
