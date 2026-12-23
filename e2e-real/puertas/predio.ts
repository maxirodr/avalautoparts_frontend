import type { Escenarios } from '../../scripts/puerta/escenario.ts'
import { configuracion } from './predio/configuracion.ts'
import { lugares } from './predio/lugares.ts'
import { recepcion } from './predio/recepcion.ts'

/** Qué hace cada acción de docs/qa/puertas/esperado/predio.json y cómo se comprueba. */
export const escenarios: Escenarios = { ...recepcion, ...lugares, ...configuracion }
