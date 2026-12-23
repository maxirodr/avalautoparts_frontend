import type { Page } from '@playwright/test'
import type { Contexto } from '../../../../scripts/puerta/escenario.ts'
import type { Pantallas } from '../../../../scripts/puerta/pantalla.ts'
import { boton } from '../../identidad/pantallas/personas.ts'
import { propios } from '../propios.ts'

const BANDEJA = 'avisos'
const MI_CUENTA = { camino: 'mi-cuenta', pantallaEntera: true }
const SE_PUEDE = ':enabled'
const conAviso = propios['aviso-leer']

/** La bandeja con un aviso sin leer de esa persona, armado como en la llamada directa. */
async function conUnoSinLeer(contexto: Contexto): Promise<string> {
  if (!contexto.conSesion) return BANDEJA
  if (typeof conAviso !== 'function') {
    throw new Error('Falta el escenario que le hace llegar un aviso.')
  }
  await conAviso(contexto)
  return BANDEJA
}

const recibirPorCorreo = (page: Page) =>
  page.getByRole('checkbox', { name: 'Recibir mis avisos también por correo' })

/** La bandeja, la campana y el correo propio desde Mi cuenta: lo de cada persona. */
export const bandeja: Pantallas = {
  'avisos-listar': {
    camino: BANDEJA,
    control: (page) =>
      page
        .getByRole('table', { name: 'Avisos' })
        .or(page.getByText('No tenés avisos sin leer', { exact: true })),
  },
  'avisos-resumen': {
    camino: '',
    // La campana de la barra: «Avisos» o «Avisos: N sin leer».
    control: (page) => page.getByRole('link', { name: /^Avisos(: \d+\+? sin leer)?$/ }),
  },
  'aviso-leer': {
    camino: conUnoSinLeer,
    control: (page) =>
      page.getByRole('button', { name: /^Marcar como leído: / }).and(page.locator(SE_PUEDE)),
  },
  'avisos-leer-todos': {
    camino: conUnoSinLeer,
    control: (page) => boton('Marcar todos como leídos')(page).and(page.locator(SE_PUEDE)),
  },
  'mi-correo-ver': { ...MI_CUENTA, control: recibirPorCorreo },
  'mi-correo-cambiar': {
    ...MI_CUENTA,
    control: (page) => recibirPorCorreo(page).and(page.locator(SE_PUEDE)),
  },
}
