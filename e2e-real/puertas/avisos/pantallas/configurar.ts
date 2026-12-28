import type { Locator, Page } from '@playwright/test'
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
// A quién se le avisa el reclamo de facturas de compra (H-ADM-25): va en Pagos, de Administración.
const PAGOS = { camino: 'pagos', entrada: 'Pagos' }
/**
 * Lo que se cambia en una pantalla que solo lectura abre para mirar: se juzga por el control que
 * cambia algo, no por la entrada del menú ni por «sin permiso».
 */
const soloLaPantalla = ({ camino }: { camino: string }) => ({ camino })
const SOLO_MIRA =
  'la lista para elegir aparece solo al cambiar a quién se avisa; quien solo consulta ve a quién se avisa, no a quién podría elegir'
// La ficha de una compañía nueva, con un tramitador: la arma Administración (H-ADM-10, E1-AVI-03).
const COMPANIA = {
  camino: async ({ mundo, unico }: Contexto) =>
    `companias/${(await companiaNueva(mundo, unico)).uuid}`,
}
const quienLeLlega = (page: Page) =>
  page.getByRole('region', { name: 'A quién le llega cada aviso' })

const quienRecibe = (page: Page) =>
  page.getByRole('region', { name: 'A quién se le avisa un intento fuera de horario' })
const quienRecibeFacturas = (page: Page) =>
  page.getByRole('region', { name: 'A quién se le avisa el reclamo de facturas de compra' })
const cambiarQuien = (region: (page: Page) => Locator) => (page: Page) =>
  region(page).getByRole('button', { name: 'Cambiar a quién se avisa' })
const conOpciones = (page: Page) =>
  ventana('A quién se le avisa')(page).getByRole('group', { name: 'Estas personas' })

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
    ...soloLaPantalla(POR_CORREO),
    control: (page) =>
      page.getByRole('checkbox', { name: /^Avisos por correo para / }).and(page.locator(SE_PUEDE)),
  },
  'suscripcion-horario-ver': { ...HORARIOS, control: quienRecibe },
  'suscripcion-horario-cambiar': {
    ...soloLaPantalla(HORARIOS),
    control: cambiarQuien(quienRecibe),
    abre: ventana('A quién se le avisa'),
  },
  'suscripcion-horario-opciones': {
    ...HORARIOS,
    control: cambiarQuien(quienRecibe),
    abre: conOpciones,
    sinPantalla: { 'solo-lectura': SOLO_MIRA },
  },
  'suscripcion-facturas-ver': { ...PAGOS, control: quienRecibeFacturas },
  'suscripcion-facturas-cambiar': {
    ...soloLaPantalla(PAGOS),
    control: cambiarQuien(quienRecibeFacturas),
    abre: ventana('A quién se le avisa'),
  },
  'suscripcion-facturas-opciones': {
    ...PAGOS,
    control: cambiarQuien(quienRecibeFacturas),
    abre: conOpciones,
    sinPantalla: { 'solo-lectura': SOLO_MIRA },
  },
  'plantillas-ver': {
    ...TEXTOS,
    control: (page) =>
      page
        .getByRole('table', { name: 'Textos de los avisos' })
        .or(page.getByText('Todavía no hay textos cargados', { exact: true })),
  },
  'plantillas-cambiar': {
    ...soloLaPantalla(TEXTOS),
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
