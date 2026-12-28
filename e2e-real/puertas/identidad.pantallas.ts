import type { Pantallas } from '../../scripts/puerta/pantalla.ts'
import { borradores } from './identidad/pantallas/borradores.ts'
import { entrar } from './identidad/pantallas/entrar.ts'
import { permisos } from './identidad/pantallas/permisos.ts'
import { personas } from './identidad/pantallas/personas.ts'

/** Dónde se hace cada acción de Identidad en el sistema, y con qué. */
export const pantallas: Pantallas = { ...entrar, ...borradores, ...personas, ...permisos }
