import type { Escenarios } from '../../scripts/puerta/escenario.ts'
import { consultas } from './ordenes/consultas.ts'
import { logistica } from './ordenes/logistica.ts'
import { trabajo } from './ordenes/trabajo.ts'

/** Qué hace cada acción de docs/qa/puertas/esperado/ordenes.json y cómo se comprueba. */
export const escenarios: Escenarios = { ...consultas, ...trabajo, ...logistica }
