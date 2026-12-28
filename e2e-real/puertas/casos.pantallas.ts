import type { Pantallas } from '../../scripts/puerta/pantalla.ts'
import { casos } from './casos/pantallas/casos.ts'
import { companias } from './casos/pantallas/companias.ts'
import { logistica } from './casos/pantallas/logistica.ts'

/** Dónde se hace cada acción de Casos en el sistema, y con qué. */
export const pantallas: Pantallas = { ...casos, ...logistica, ...companias }
