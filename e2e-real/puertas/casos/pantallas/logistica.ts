import { z } from 'zod'
import { datos } from '../../../../scripts/puerta/cliente.ts'
import type { Contexto } from '../../../../scripts/puerta/escenario.ts'
import type { EnPantalla, Pantallas } from '../../../../scripts/puerta/pantalla.ts'
import { administracion, casoNuevo, dosLugares, unTransporte } from '../datos.ts'
import { boton, comoAdministracion, conTraslado, titulo, ventana } from './comunes.ts'

const LOGISTICA = { entrada: 'Logística', pantallaEntera: true }

/** Una batea armada por Administración, en el estado que la acción necesita. */
const bateaEn =
  (pasos: string[] = []) =>
  async (contexto: Contexto): Promise<string> => {
    const { mundo, unico } = contexto
    const casos = [await casoNuevo(mundo, `${unico}a`)]
    const [origen, destino] = await dosLugares(mundo)
    const admin = await administracion(mundo)
    const armada = {
      casos,
      origen,
      destino,
      grua_propia: false,
      transporte: await unTransporte(mundo),
    }
    const { uuid } = datos(
      await admin.post('/casos/bateas', armada),
      z.object({ uuid: z.string() }),
    )
    for (const paso of pasos)
      await comoAdministracion(contexto, (a) => a.post(`/casos/bateas/${uuid}/${paso}`))
    return `logistica/bateas/${uuid}`
  }
const enLaBatea = (control: EnPantalla['control'], pasos: string[] = []): EnPantalla => ({
  camino: bateaEn(pasos),
  control,
  abre: ventana(/./),
})

export const logistica: Pantallas = {
  'logistica-vehiculos': {
    ...LOGISTICA,
    camino: 'logistica',
    control: (page) => page.getByRole('table', { name: 'Dónde está cada vehículo' }),
  },
  'traslados-index': {
    ...LOGISTICA,
    camino: async (contexto) => {
      await conTraslado(contexto, await casoNuevo(contexto.mundo, contexto.unico))
      return 'logistica/traslados'
    },
    control: (page) => page.getByRole('heading', { name: /Orden \d+$/ }),
  },
  // Los choferes registran la salida y la llegada en los traslados en curso: no abren la ficha del caso.
  'tramos-salida': {
    camino: async (contexto) => {
      await conTraslado(contexto, await casoNuevo(contexto.mundo, contexto.unico))
      return 'logistica/traslados'
    },
    control: boton('Registrar la salida'),
    abre: ventana(/^Salió /),
  },
  'tramos-llegada': {
    camino: async (contexto) => {
      const { tramo } = await conTraslado(contexto, await casoNuevo(contexto.mundo, contexto.unico))
      await comoAdministracion(contexto, (a) => a.post(`/casos/tramos/${tramo}/salida`))
      return 'logistica/traslados'
    },
    control: boton('Registrar la llegada'),
    abre: ventana(/^Llegó /),
  },
  'traslados-show': {
    ...LOGISTICA,
    camino: async (contexto) => {
      await conTraslado(contexto, await casoNuevo(contexto.mundo, contexto.unico))
      return 'logistica/traslados'
    },
    control: (page) => page.getByRole('heading', { name: /Orden \d+$/ }),
  },
  'bateas-index': {
    ...LOGISTICA,
    camino: async (contexto) => {
      await bateaEn()(contexto)
      return 'logistica/bateas'
    },
    control: (page) => page.getByRole('table', { name: 'Bateas' }),
  },
  'bateas-show': { camino: bateaEn(), pantallaEntera: true, control: titulo(/^Batea \d+$/) },
  // Una acción dentro de una pantalla que también miran otros: sin la entrada del menú.
  'bateas-store': {
    camino: async (contexto) => {
      await casoNuevo(contexto.mundo, contexto.unico)
      return 'logistica'
    },
    antes: (page) => page.getByRole('checkbox', { name: /^Elegir/ }),
    control: boton(/^Armar una batea con/),
    abre: ventana('Armar una batea'),
  },
  'bateas-update': enLaBatea(boton('Corregir')),
  'bateas-cancelar': enLaBatea(boton('Cancelar la batea')),
  'bateas-salida': enLaBatea(boton('Registrar la salida')),
  'bateas-llegada': enLaBatea(boton('Registrar la llegada'), ['salida']),
  'transportes-index': {
    camino: 'logistica/transportes',
    pantallaEntera: true,
    control: (page) => page.getByRole('table', { name: 'Transportes' }),
  },
}
