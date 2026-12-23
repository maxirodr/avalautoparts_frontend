import type { Escenarios } from '../../scripts/puerta/escenario.ts'
import { depositos } from './stock/depositos.ts'
import { mostrador } from './stock/mostrador.ts'
import { sugeridas } from './stock/sugeridas.ts'

/** Qué hace cada acción de docs/qa/puertas/esperado/stock.json y cómo se comprueba. */
export const escenarios: Escenarios = { ...mostrador, ...sugeridas, ...depositos }
