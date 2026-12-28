import type { Page } from '@playwright/test'
import type { Contexto } from '../../../../scripts/puerta/escenario.ts'
import type { EnPantalla, Pantallas } from '../../../../scripts/puerta/pantalla.ts'
import { AREA_DEL_ADMINISTRADOR as PROPIA } from '../../../../scripts/puerta/personas.ts'
import { hayOpcional, pedidoAjeno, pedidoPropio, SIN_OPCIONAL } from '../autorizaciones.ts'
import { rolDescartable } from '../datos.ts'
import { boton, ventana } from './personas.ts'

const PERMISOS = { camino: 'permisos', entrada: 'Permisos', pantallaEntera: true }
/**
 * El mismo panel para lo que se cambia en él: quien lo mira sin poder cambiar entra igual (solo
 * lectura, el administrador de un área), así que lo que se prueba es que no le aparezca el control.
 */
const PANEL = { camino: 'permisos' }
/** Un rol nuevo de su área, que no es fijo: el que el administrador del área puede tocar. */
const ROL_DEL_AREA = 'Del área'
const conRolDelArea = async ({ mundo, unico }: Contexto) => {
  await rolDescartable(mundo, { nombre: `${ROL_DEL_AREA} ${unico}`, area: PROPIA })
  return 'permisos'
}
const opcionesDelRolDelArea = (page: Page) =>
  page.getByRole('button', { name: new RegExp(`^Opciones del rol ${ROL_DEL_AREA} `) })
const HORARIOS = { camino: 'horarios-de-acceso', entrada: 'Horarios', pantallaEntera: true }
const ACTIVIDAD = { camino: 'actividad', entrada: 'Actividad', pantallaEntera: true }
const NOMBRAR = 'Nombrar un administrador de área'
const VER_AREAS = 'Quién administra cada área'

const verPanel: EnPantalla = {
  ...PERMISOS,
  control: (page) => page.getByRole('region', { name: 'Grilla de permisos' }),
}
/** Un casillero que se puede tocar; con un texto, el de ese permiso. */
const casillero = (permiso: string | RegExp): EnPantalla => ({
  ...PANEL,
  control: (page) => page.getByRole('checkbox', { name: permiso }).and(page.locator(':enabled')),
})
const crearRol: EnPantalla = {
  ...PANEL,
  control: boton('Crear un rol nuevo'),
  abre: ventana('Crear un rol nuevo'),
}
const editarRol = (abre: (page: Page) => ReturnType<Page['locator']>): EnPantalla => ({
  ...PANEL,
  control: boton('Opciones del rol Vendedor'),
  abre,
})
const nombrar: EnPantalla = {
  camino: 'usuarios',
  control: boton(NOMBRAR),
  abre: ventana(NOMBRAR),
}
// Quien solo mira los horarios entra igual: lo que se prueba es que no le aparezca el botón.
const franja: EnPantalla = {
  camino: HORARIOS.camino,
  control: boton('Cambiar el horario de Vendedor'),
  abre: ventana('Horario de Vendedor'),
}
const verActividad: EnPantalla = {
  ...ACTIVIDAD,
  control: (page) => page.getByRole('table').getByRole('row').nth(1),
}

const pedido = (elegir: (contexto: Contexto) => Promise<string>) => async (contexto: Contexto) =>
  `autorizaciones/${await elegir(contexto)}`
const deOtro = pedido(({ mundo }) => pedidoAjeno(mundo))
const responder = (cual: 'Autorizar' | 'Rechazar'): EnPantalla => ({
  camino: deOtro,
  control: (page) => page.getByRole('button', { name: new RegExp(`^${cual}:`) }),
  abre: (page) => page.getByRole('dialog'),
})
const estadoDelPedido = (page: Page) => page.locator('.pedido__datos')
const bandeja = (nombre: string) => (page: Page) =>
  page.getByRole('group', { name: 'Pedidos' }).getByRole('button', { name: nombre })

const tipos: EnPantalla = {
  camino: 'autorizaciones',
  antes: bandeja('Qué pide autorización'),
  control: (page) => page.getByRole('table', { name: 'Qué pide autorización' }),
}

export const permisos: Pantallas = {
  'matriz-ver': verPanel,
  'matriz-cambiar': casillero(/— Vendedor$/),
  'matriz-protegido': casillero('Marcar «caso complicado» — Vendedor'),
  'roles-crear': crearRol,
  'roles-editar': editarRol((page) => page.getByRole('dialog').getByLabel('Nombre del rol')),
  'roles-borrar': editarRol((page) =>
    page.getByRole('dialog').getByRole('button', { name: 'Borrar el rol' }),
  ),
  // La pantalla ni ofrece borrarlo: dice por qué.
  'roles-borrar-fijo': {
    ...PANEL,
    control: boton('Opciones del rol Administrador'),
    abre: (page) => page.getByText('Es un rol fijo: no se puede renombrar ni borrar.'),
  },
  'franjas-ver': {
    ...HORARIOS,
    control: (page) => page.getByRole('table', { name: 'Horarios de acceso' }),
  },
  'franja-poner': franja,
  // Quien nombra las ve al nombrar; quien solo consulta, en su vista de lectura.
  'areas-ver': {
    camino: 'usuarios',
    control: (page) => boton(NOMBRAR)(page).or(boton(VER_AREAS)(page)),
    abre: (page) => ventana(NOMBRAR)(page).or(ventana(VER_AREAS)(page)),
  },
  'areas-administradores': nombrar,
  'area-matriz-ver': verPanel,
  'area-matriz-propia': {
    camino: conRolDelArea,
    control: (page) =>
      page
        .getByRole('checkbox', { name: new RegExp(`— ${ROL_DEL_AREA} `) })
        .and(page.locator(':enabled')),
  },
  'area-rol-editar-propia': {
    camino: conRolDelArea,
    control: opcionesDelRolDelArea,
    abre: (page) => page.getByRole('dialog').getByLabel('Nombre del rol'),
  },
  // Quien administra el área abre las opciones del rol para renombrarlo: borrar no le aparece.
  'area-rol-borrar': {
    camino: conRolDelArea,
    antes: opcionesDelRolDelArea,
    control: (page) => page.getByRole('dialog').getByRole('button', { name: 'Borrar el rol' }),
  },
  'area-matriz-ajena': casillero('Marcar «caso complicado» — Vendedor'),
  'area-roles-crear': crearRol,
  'area-areas-administradores': nombrar,
  'area-franja': franja,
  'area-actividad': verActividad,
  'actividad-ver': verActividad,
  'actividad-acciones': {
    ...ACTIVIDAD,
    control: (page) =>
      page.getByLabel('Tipo').filter({ has: page.locator('option:not([value=""])') }),
  },
  'actividad-personas': { ...ACTIVIDAD, control: (page) => page.getByLabel('Persona') },
  'actividad-exportar': { ...ACTIVIDAD, control: boton('Exportar a Excel') },
  'autorizaciones-mias': {
    camino: 'autorizaciones',
    antes: bandeja('Lo que pediste'),
    control: (page) =>
      page.getByRole('table').or(page.getByText('No pediste ninguna autorización')),
  },
  // Con un pedido de otro esperando: quien autoriza lo ve en la lista; los demás la ven vacía.
  'autorizaciones-pendientes': {
    camino: async (contexto) => {
      await deOtro(contexto)
      return 'autorizaciones'
    },
    control: (page) =>
      page.getByRole('table', { name: 'Esperan tu respuesta' }).getByRole('row').nth(1),
  },
  'autorizacion-ver-propia': { camino: pedido(pedidoPropio), control: estadoDelPedido },
  'autorizacion-ver-ajena': { camino: deOtro, pantallaEntera: true, control: estadoDelPedido },
  'autorizacion-aprobar': responder('Autorizar'),
  'autorizacion-rechazar': responder('Rechazar'),
  'autorizaciones-tipos-ver': tipos,
  // La que hay no se puede apagar: a quien configura se le muestra, y dice que siempre pide.
  'autorizaciones-tipos-cambiar': {
    ...tipos,
    control: (page) => page.getByText('Siempre pide autorización'),
  },
  'autorizaciones-tipos-cambiar-opcional': {
    ...tipos,
    control: (page) =>
      page
        .getByRole('checkbox', { name: /^Pedir autorización para/ })
        .and(page.locator(':enabled')),
    siNoCuenta: async ({ mundo }) => ((await hayOpcional(mundo)) ? null : SIN_OPCIONAL),
  },
}
