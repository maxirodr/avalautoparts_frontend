import type { Page } from '@playwright/test'
import type { Contexto } from '../../../../scripts/puerta/escenario.ts'
import type { Pantallas } from '../../../../scripts/puerta/pantalla.ts'
import { companiaNueva } from '../configurar.ts'
import { ventana } from '../../identidad/pantallas/personas.ts'

const SE_PUEDE = ':enabled'
const POR_CORREO = { camino: 'usuarios/avisos-por-correo', pantallaEntera: true }
const HORARIOS = { camino: 'horarios-de-acceso', entrada: 'Horarios', pantallaEntera: true }
const TEXTOS = {
  camino: 'textos-de-los-avisos',
  entrada: 'Textos de avisos',
  pantallaEntera: true,
}
const SIN_FACTURAS =
  'el front todavía no tiene la pantalla para elegir a quién se le avisa la factura de compra que falta (H-ADM-25)'
// La ficha de una compañía nueva, con un tramitador: la arma Administración (H-ADM-10, E1-AVI-03).
const COMPANIA = {
  camino: async ({ mundo, unico }: Contexto) =>
    `companias/${(await companiaNueva(mundo, unico)).uuid}`,
}
const quienLeLlega = (page: Page) =>
  page.getByRole('region', { name: 'A quién le llega cada aviso' })

const quienRecibe = (page: Page) =>
  page.getByRole('region', { name: 'A quién se le avisa un intento fuera de horario' })

/** Lo que se configura de los avisos: el correo de cada persona, a quién se avisa y los textos. */
export const configurar: Pantallas = {
  'preferencias-ver': {
    ...POR_CORREO,
    control: (page) =>
      page
        .getByRole('table', { name: 'Avisos por correo' })
        .or(page.getByText('No hay personas con acceso', { exact: true })),
  },
  'preferencias-cambiar': {
    ...POR_CORREO,
    control: (page) =>
      page.getByRole('checkbox', { name: /^Avisos por correo para / }).and(page.locator(SE_PUEDE)),
  },
  'suscripcion-horario-ver': { ...HORARIOS, control: quienRecibe },
  'suscripcion-horario-cambiar': {
    ...HORARIOS,
    control: (page) => quienRecibe(page).getByRole('button', { name: 'Cambiar a quién se avisa' }),
    abre: ventana('A quién se le avisa'),
  },
  'suscripcion-facturas-ver': { sinProbar: SIN_FACTURAS },
  'suscripcion-facturas-cambiar': { sinProbar: SIN_FACTURAS },
  'plantillas-ver': {
    ...TEXTOS,
    control: (page) =>
      page
        .getByRole('table', { name: 'Textos de los avisos' })
        .or(page.getByText('Todavía no hay textos cargados', { exact: true })),
  },
  'plantillas-cambiar': {
    ...TEXTOS,
    control: (page) => page.getByRole('button', { name: /^Editar el texto de / }),
    abre: (page) => page.getByRole('dialog'),
  },
  'compania-tramitadores-ver': { ...COMPANIA, control: quienLeLlega },
  'compania-tramitadores-cambiar': {
    ...COMPANIA,
    control: (page) => quienLeLlega(page).getByRole('checkbox').and(page.locator(SE_PUEDE)),
  },
  'compania-envios-ver': {
    ...COMPANIA,
    control: (page) => page.getByRole('region', { name: 'Lo que se le avisó' }),
  },
}
