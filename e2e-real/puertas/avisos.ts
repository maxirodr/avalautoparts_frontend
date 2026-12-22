import type { Escenarios } from '../../scripts/puerta/escenario.ts'
import { configurar } from './avisos/configurar.ts'
import { propios } from './avisos/propios.ts'

/** Qué hace cada acción de docs/qa/puertas/esperado/avisos.json y cómo se comprueba. */
export const escenarios: Escenarios = { ...propios, ...configurar }
