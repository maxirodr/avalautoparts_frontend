import type { Page } from '@playwright/test'
import type { Contexto } from '../../scripts/puerta/escenario.ts'
import type { EnPantalla, Pantallas } from '../../scripts/puerta/pantalla.ts'
import { administracion, conPapel, hoy } from './casos/datos.ts'
import { un08 } from './casos08/datos.ts'

const boton = (name: string | RegExp) => (page: Page) =>
  page.getByRole('button', { name, exact: typeof name === 'string' })
const ventana = (page: Page) => page.getByRole('dialog')

type Etapa = Parameters<typeof un08>[2]
const expediente =
  (etapa: Etapa = 'nuevo', antes?: (contexto: Contexto, caso: string) => Promise<unknown>) =>
  async (contexto: Contexto): Promise<string> => {
    const caso = await un08(contexto.mundo, contexto.unico, etapa)
    if (antes !== undefined) await antes(contexto, caso)
    return `circuito-del-08/${caso}`
  }
const cargar = (
  control: EnPantalla['control'],
  etapa: Etapa = 'nuevo',
  antes?: (contexto: Contexto, caso: string) => Promise<unknown>,
): EnPantalla => ({ camino: expediente(etapa, antes), control, abre: ventana })

const conTenencia =
  (tipo: string) =>
  async ({ mundo }: Contexto, caso: string) => {
    const admin = await administracion(mundo)
    await admin.mandarFormulario(`/casos08/${caso}/tenencias`, conPapel({ tipo, fecha: hoy() }))
  }
const conCuota = async ({ mundo, unico }: Contexto, caso: string) => {
  const admin = await administracion(mundo)
  const cuota = {
    ente: 'provincia',
    periodo: `C${unico}`.slice(-20),
    importe: 150000,
    vence_el: hoy(),
  }
  await admin.post(`/casos08/${caso}/cuotas`, cuota)
}

const LISTA = { camino: 'circuito-del-08', entrada: 'Circuito del 08', pantallaEntera: true }

export const pantallas: Pantallas = {
  index: {
    ...LISTA,
    control: (page) => page.getByRole('table', { name: 'Vehículos del circuito del 08' }),
  },
  resumen: { ...LISTA, control: (page) => page.getByLabel('Qué falta hacer') },
  show: {
    camino: expediente(),
    pantallaEntera: true,
    control: (page) => page.getByRole('heading', { level: 1, name: /^08 · RP/ }),
  },
  'guardar-datos': cargar(boton('Cargar los datos')),
  'registrar-compra': cargar(boton('Registrar la factura de compra'), 'con-datos'),
  transferir: cargar(boton('Registrar una transferencia'), 'con-datos'),
  'registrar-venta': cargar(boton('Registrar la venta'), 'de-aval'),
  'registrar-denuncia': cargar(boton('Registrar la denuncia de venta'), 'vendido'),
  'pedir-denuncia': {
    camino: expediente('con-datos'),
    control: (page) => page.getByLabel('Lleva denuncia de venta'),
  },
  'completar-tramite': cargar(boton(/^Registrar: /), 'de-aval'),
  'registrar-paso-de-exencion': cargar(boton('Registrar un paso'), 'de-aval'),
  'controlar-exencion': cargar(boton('Controlar las cuotas'), 'de-aval'),
  'abrir-tenencia': cargar(boton('Registrar estadía o flota'), 'de-aval'),
  'cerrar-tenencia': cargar(boton(/^Registrar la salida de /), 'de-aval', conTenencia('estadia')),
  'registrar-seguro': cargar(
    boton('Registrar un pago del seguro'),
    'de-aval',
    conTenencia('flota'),
  ),
  'registrar-cuota': cargar(boton('Cargar una cuota'), 'de-aval'),
  'pagar-cuota': cargar(boton(/^Pagar la cuota /), 'de-aval', conCuota),
  'registrar-multa': cargar(boton('Registrar una multa'), 'de-aval'),
  'vuelve-a-la-baja': cargar(boton('Vuelve a la baja'), 'con-datos'),
}
