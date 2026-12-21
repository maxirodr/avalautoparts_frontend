import type { Escenarios } from '../../scripts/puerta/escenario.ts'
import { actividad } from './identidad/actividad.ts'
import { ajustes } from './identidad/ajustes.ts'
import { areas } from './identidad/areas.ts'
import { autorizaciones } from './identidad/autorizaciones.ts'
import { misBorradores } from './identidad/borradores.ts'
import { entrar } from './identidad/entrar.ts'
import { perfil } from './identidad/perfil.ts'
import { personas } from './identidad/personas.ts'
import { roles } from './identidad/roles.ts'
import { sucursales } from './identidad/sucursales.ts'
import { valores } from './identidad/valores.ts'

/** Qué hace cada acción de docs/qa/puertas/esperado/identidad.json y cómo se comprueba. */
export const escenarios: Escenarios = {
  ...entrar,
  ...perfil,
  ...sucursales,
  ...personas,
  ...ajustes,
  ...roles,
  ...areas,
  ...actividad,
  ...autorizaciones,
  ...valores,
  ...misBorradores,
}
