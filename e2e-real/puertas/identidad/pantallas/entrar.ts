import type { Page } from '@playwright/test'
import type { Pantallas } from '../../../../scripts/puerta/pantalla.ts'
import { correoDe } from '../datos.ts'
import { boton, ventana } from './personas.ts'

const MI_CUENTA = { camino: 'mi-cuenta', pantallaEntera: true }
/** El menú de la persona, arriba a la derecha. */
const menuPropio = (page: Page) => page.locator('.user-menu__toggle')
// Los valores configurables (E1-IDE-09): los cambia el sistema; solo lectura los mira.
// Las palabras de los estados (E1-IDE-09 (2)): las cambia el sistema; solo lectura las mira.
const PALABRAS = {
  camino: 'palabras-de-los-estados',
  entrada: 'Palabras de los estados',
  pantallaEntera: true,
}
const PARAMETROS = { camino: 'parametros', entrada: 'Parámetros', pantallaEntera: true }

/** Lo de entrar, salir y la propia cuenta. Entrar en sí lo hace la puerta con cada usuario. */
export const entrar: Pantallas = {
  logout: { camino: '', antes: menuPropio, control: boton('Cerrar sesión') },
  me: {
    ...MI_CUENTA,
    control: (page) => page.getByRole('heading', { level: 1, name: 'Mi cuenta' }),
  },
  inicio: {
    camino: '',
    entrada: 'Inicio',
    control: (page) =>
      page.getByRole('navigation', { name: 'Lo que hago todo el día' }).getByRole('link'),
    // DH-33: Facturación no tiene pantallas en la Entrega 1; su inicio lo dice y la lleva a Mi cuenta.
    vacia: (page) =>
      page
        .getByRole('main')
        .filter({ hasText: 'Todavía no hay nada para mostrarte acá' })
        .getByRole('link', { name: 'Ir a Mi cuenta' }),
  },
  'contrasena-olvido': {
    camino: 'olvide-mi-contrasena',
    sinSesion: true,
    control: boton('Mandarme el enlace'),
  },
  'contrasena-restablecer': {
    camino: ({ usuario }) =>
      Promise.resolve(
        `recuperar-contrasena?token=x&email=${encodeURIComponent(correoDe(usuario))}`,
      ),
    sinSesion: true,
    control: boton('Guardar la contraseña'),
  },
  'mi-contrasena': {
    ...MI_CUENTA,
    control: boton('Cambiar mi contraseña'),
    abre: ventana('Cambiar mi contraseña'),
  },
  'cerrar-otras-sesiones': {
    ...MI_CUENTA,
    control: boton('Cerrar sesión en otros equipos'),
    abre: ventana('Cerrar sesión en otros equipos'),
  },
  'sucursales-ver': {
    camino: 'entrar',
    sinSesion: true,
    control: (page) =>
      page.getByLabel('Sucursal').filter({ has: page.locator('option', { hasText: 'Centro' }) }),
  },
  'sucursal-cambiar': {
    camino: '',
    antes: menuPropio,
    control: boton('Cambiar de sucursal'),
    abre: ventana('Cambiar de sucursal'),
  },
  'parametros-ver': {
    ...PARAMETROS,
    control: (page) => page.getByRole('main').getByRole('table').first(),
  },
  'parametros-cambiar': {
    camino: PARAMETROS.camino,
    control: (page) => page.getByRole('button', { name: /^Cambiar: / }),
    abre: ventana('Cambiar el valor'),
  },
  'etiquetas-ver': {
    ...PALABRAS,
    control: (page) => page.getByRole('main').getByRole('table').first(),
  },
  'etiquetas-cambiar': {
    camino: PALABRAS.camino,
    control: (page) => page.getByRole('button', { name: /^Cambiar la palabra de / }),
    abre: ventana('Cambiar la palabra'),
  },
  // El alta de un caso se guarda sola; el botón es para irse sabiendo que quedó.
  'borrador-guardar-alta': {
    camino: 'casos/nuevo',
    control: (page) => page.getByRole('button', { name: 'Guardar borrador', exact: true }),
  },
}
