import type { Page } from '@playwright/test'
import type { Contexto } from '../../../../scripts/puerta/escenario.ts'
import type { EnPantalla, Pantallas } from '../../../../scripts/puerta/pantalla.ts'
import type { Mundo } from '../../../../scripts/puerta/mundo.ts'
import { preparar, tramiteArmado, tramiteEnviado } from '../datos.ts'
import { conPiezaDelIngeniero } from '../ficha.ts'
import { obleaParaPegar } from '../obleas.ts'
import { conPlanilla } from '../planillas.ts'

export const boton = (name: string | RegExp) => (page: Page) =>
  page.getByRole('button', { name, exact: typeof name === 'string' })
export const ventana = (name: string | RegExp) => (page: Page) => page.getByRole('dialog', { name })
export const titulo = (name: string | RegExp) => (page: Page) =>
  page.getByRole('heading', { name, level: 1 })

type Preparado = (mundo: Mundo) => Promise<string>

/** La ficha de un trámite armado para la celda. */
const enLaFicha =
  (armar: Preparado, resto = '') =>
  async ({ mundo }: Contexto) =>
    `tramites/${await armar(mundo)}${resto}`

const armado: Preparado = async (mundo) => (await tramiteArmado(mundo)).tramite
const enviado: Preparado = async (mundo) => (await tramiteEnviado(mundo)).tramite
const rechazado: Preparado = async (mundo) => {
  const tramite = await enviado(mundo)
  await preparar(mundo, (a) => a.post(`/tramites/${tramite}/rechazar`, { motivo: 'Para rehacer' }))
  return tramite
}
const conLaPlanilla: Preparado = async (mundo) => (await conPlanilla(mundo)).tramite

/**
 * Lo que se hace desde la ficha: quien no puede no ve el control. La ficha entera la puede mirar
 * quien solo lee, así que la dirección solo dice que no tiene permiso en lo que es leer.
 */
const ficha = (armar: Preparado, control: EnPantalla['control'], abre?: EnPantalla['abre']) => ({
  camino: enLaFicha(armar),
  control,
  ...(abre === undefined ? {} : { abre }),
})

const FICHA = /^Baja · /

export const pantallasDeLaFicha: Pantallas = {
  'tramite-ver': { ...ficha(armado, titulo(FICHA)), pantallaEntera: true },
  'piezas-posibles-ver': {
    camino: enLaFicha(armado, '/piezas'),
    pantallaEntera: true,
    control: titulo(/^Piezas recuperables · /),
  },
  'piezas-armar-lista': ficha(
    armado,
    (page) => page.getByRole('link', { name: 'Armar la lista' }),
    titulo(/^Piezas recuperables · /),
  ),
  'anexo-ingeniero': ficha(conPiezaDelIngeniero, boton(/^Emitir el anexo/)),
  'tramite-presentar': ficha(armado, boton('Presentar la lista de piezas')),
  'documentacion-en-bahia': ficha(armado, boton('Ya está la documentación en Bahía Blanca')),
  'tramite-enviar': ficha(armado, boton('Registrar el envío al ente')),
  'circuito-cambiar': ficha(armado, boton('Cambiar el circuito'), ventana('Cambiar el circuito')),
  'correo-registro': ficha(
    enviado,
    boton('Cargar el correo del registro'),
    ventana('Correo del registro'),
  ),
  'reiterativo-reenviar': ficha(enviado, boton('Volver a mandar la planilla')),
  'reiterativo-por-fuera': ficha(enviado, boton('Anotar que ya la mandé por fuera')),
  'tramite-rechazar': ficha(
    enviado,
    boton('Registrar un rechazo'),
    ventana('Registrar un rechazo del ente'),
  ),
  'tramite-rehacer': ficha(rechazado, boton('Volver a armar el trámite')),
  'tramite-finalizar': ficha(
    enviado,
    boton('Registrar la aprobación'),
    ventana('Registrar la aprobación'),
  ),
  'fecha-fin-un-caso': ficha(
    enviado,
    boton('Cargar la fecha de fin'),
    ventana('Fecha de fin de trámite'),
  ),
  // Administración la ve en la ficha; el depósito, desde lo que tiene para pegar (DN-50).
  'planillas-ver': {
    camino: async ({ usuario, mundo }) => {
      if (usuario !== 'deposito') return `tramites/${await conLaPlanilla(mundo)}`
      await obleaParaPegar(mundo)
      return 'obleas/para-pegar'
    },
    pantallaEntera: true,
    control: (page) =>
      page
        .getByRole('region', { name: 'Planilla del ente' })
        .or(page.getByRole('button', { name: /^Planilla de RP / }))
        .first(),
  },
  'planilla-subir': ficha(
    enviado,
    (page) => page.getByRole('link', { name: 'Importar la planilla del ente' }),
    titulo('Importar la planilla del ente'),
  ),
  'planilla-ver': {
    camino: enLaFicha(conLaPlanilla, '/planilla'),
    pantallaEntera: true,
    control: (page) => page.getByRole('group', { name: 'Qué renglones mirar' }),
  },
  'planilla-corregir-renglones': {
    camino: enLaFicha(conLaPlanilla, '/planilla'),
    control: boton(/^Elegir la pieza del renglón /),
    abre: ventana('Qué pieza es'),
  },
  'planilla-cargar': {
    camino: enLaFicha(conLaPlanilla, '/planilla'),
    control: boton(/^Confirmar y asignar /),
  },
}
