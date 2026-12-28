import type { Page } from '@playwright/test'
import type { Contexto } from '../../../../scripts/puerta/escenario.ts'
import type { EnPantalla, Pantallas } from '../../../../scripts/puerta/pantalla.ts'
import { crearPersona } from '../../../../scripts/puerta/personas.ts'
import { ponerleAjuste } from '../ajustes.ts'
import { AJENA, permisoDelArea, PROPIA } from '../areas.ts'
import { CASO_COMPLICADO, uuidDe } from '../datos.ts'

export const boton = (name: string) => (page: Page) =>
  page.getByRole('button', { name, exact: true })
export const ventana = (name: string) => (page: Page) => page.getByRole('dialog', { name })
const SE_PUEDE = ':enabled'
/** Un rol que se le puede tildar: el que está apagado no cuenta como ofrecido. */
const rolElegible = (page: Page) =>
  page.getByRole('region', { name: 'Roles' }).getByRole('checkbox').and(page.locator(SE_PUEDE))

interface Quien {
  area?: string
  ajuste?: (contexto: Contexto) => Promise<string>
}

/** La ficha de alguien que no es de los 12, con el ajuste que haga falta. */
const ficha =
  ({ area, ajuste }: Quien = {}) =>
  async (contexto: Contexto): Promise<string> => {
    const { mundo, unico } = contexto
    const { uuid } = await crearPersona(mundo, {
      usuario: `v${unico}`,
      roles: ajuste === undefined ? ['Vendedor'] : [],
      ...(area === undefined ? {} : { area }),
    })
    if (ajuste !== undefined) await ponerleAjuste(mundo, uuid, await ajuste(contexto))
    return `usuarios/${uuid}`
  }
const miFicha = async ({ mundo, usuario }: Contexto) => `usuarios/${await uuidDe(mundo, usuario)}`

const LISTA = { camino: 'usuarios', entrada: 'Usuarios', pantallaEntera: true }
/** La misma lista para dar de alta: quien la mira sin poder dar de alta entra igual. */
const EN_LA_LISTA = { camino: 'usuarios' }
const SOLO_MIRA =
  'lo que se puede elegir aparece solo al dar de alta o cambiar a alguien; quien solo consulta no elige'
const ver = (quien?: Quien): EnPantalla => ({
  camino: ficha(quien),
  pantallaEntera: true,
  control: (page) => page.getByRole('heading', { level: 1, name: /^Descartable/ }),
})
const editar = (quien?: Quien): EnPantalla => ({
  camino: ficha(quien),
  control: boton('Sacar el acceso'),
  abre: (page) => page.getByRole('dialog', { name: /^Sacar el acceso/ }),
})
const cambiarRoles = (quien?: Quien): EnPantalla => ({ camino: ficha(quien), control: rolElegible })
const alta: EnPantalla = {
  ...EN_LA_LISTA,
  control: boton('Dar de alta una persona'),
  abre: ventana('Dar de alta una persona'),
}
/** El acceso está entre los que puede elegir: una opción de una lista cerrada no "se ve" sola. */
const ajustar = (camino: EnPantalla['camino'], opcion: string): EnPantalla => ({
  camino,
  antes: boton('Sumar o quitar un acceso'),
  control: (page) =>
    page
      .getByRole('dialog')
      .getByLabel('Acceso', { exact: true })
      .filter({
        has: page.locator(opcion),
      }),
})
const CUALQUIERA = 'option:not([value=""])'
const PROTEGIDO = 'option[value="casos.marcar_complicado"]'
const sacarAjuste = (quien: Quien): EnPantalla => ({
  camino: ficha(quien),
  control: (page) => page.getByRole('button', { name: /^Deshacer/ }),
})

const delArea =
  (area: string) =>
  ({ mundo }: Contexto) =>
    permisoDelArea(mundo, area)

export const personas: Pantallas = {
  'usuarios-listar': {
    ...LISTA,
    control: (page) => page.getByRole('table', { name: 'Personas' }),
  },
  'usuarios-resumen': {
    ...LISTA,
    control: (page) =>
      page.getByRole('group', { name: 'Personas' }).getByRole('button', { name: /Con acceso.*\d/ }),
  },
  'usuarios-opciones': { ...alta, sinPantalla: { 'solo-lectura': SOLO_MIRA } },
  'usuarios-ver': ver(),
  'usuarios-alta': alta,
  'usuarios-editar': editar(),
  'usuarios-roles': cambiarRoles(),
  'usuarios-roles-propios': { camino: miFicha, control: rolElegible },
  'ajuste-poner': ajustar(ficha(), CUALQUIERA),
  'ajuste-sacar': sacarAjuste({ ajuste: () => Promise.resolve('casos.ver') }),
  'ajuste-propio': ajustar(miFicha, CUALQUIERA),
  'ajuste-protegido-poner': ajustar(ficha(), PROTEGIDO),
  'ajuste-protegido-sacar': sacarAjuste({
    ajuste: () => Promise.resolve(CASO_COMPLICADO[0] ?? ''),
  }),
  'area-usuarios-listar': {
    ...LISTA,
    control: (page) => page.getByRole('table', { name: 'Personas' }),
  },
  'area-usuarios-opciones': { ...alta, sinPantalla: { 'solo-lectura': SOLO_MIRA } },
  'area-usuarios-ver-propia': ver({ area: PROPIA }),
  'area-usuarios-ver-ajena': ver({ area: AJENA }),
  'area-usuarios-alta-propia': altaEnElArea(PROPIA),
  'area-usuarios-alta-ajena': altaEnElArea(AJENA),
  'area-usuarios-editar-propia': editar({ area: PROPIA }),
  'area-usuarios-editar-ajena': editar({ area: AJENA }),
  'area-roles-propia': cambiarRoles({ area: PROPIA }),
  'area-roles-de-otra-area': {
    camino: ficha({ area: PROPIA }),
    control: (page) =>
      page.getByRole('checkbox', { name: 'Vendedor', exact: true }).and(page.locator(SE_PUEDE)),
  },
  'area-ajuste-propia': ajustar(ficha({ area: PROPIA }), CUALQUIERA),
  'area-ajuste-sacar-propia': sacarAjuste({ area: PROPIA, ajuste: delArea(PROPIA) }),
  'area-ajuste-ajena': ajustar(ficha({ area: AJENA }), CUALQUIERA),
  // Sin roles, con un acceso de su área: con el Vendedor ya tendría todos los de Ventas.
  'area-ajuste-permiso-de-otra-area': ajustar(
    ficha({ area: PROPIA, ajuste: delArea(PROPIA) }),
    `optgroup[label="${AJENA}"]`,
  ),
  'area-ajuste-a-si-mismo': ajustar(miFicha, CUALQUIERA),
  'area-ajuste-protegido': ajustar(ficha({ area: PROPIA }), PROTEGIDO),
}

/** Dar de alta eligiendo esa área: si no la puede elegir, no se la ofrece. */
function altaEnElArea(area: string): EnPantalla {
  return {
    ...EN_LA_LISTA,
    antes: boton('Dar de alta una persona'),
    control: (page) =>
      page
        .getByRole('dialog')
        .getByLabel('Área')
        .filter({ has: page.locator('option:enabled', { hasText: area }) }),
  }
}
