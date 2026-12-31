import type { Escenarios } from '../../scripts/puerta/escenario.ts'
import { deposito } from './stock/deposito.ts'
import { depositos } from './stock/depositos.ts'
import { escenariosDeFaltantes } from './stock/faltantes.ts'
import { mostrador } from './stock/mostrador.ts'
import { obleas } from './stock/obleas.ts'
import { remitos } from './stock/remitos.ts'
import { sugeridas } from './stock/sugeridas.ts'

/** Qué hace cada acción de docs/qa/puertas/esperado/stock.json y cómo se comprueba. */
export const escenarios: Escenarios = {
  ...mostrador,
  ...sugeridas,
  ...depositos,
  ...deposito,
  ...obleas,
  ...remitos,
  ...escenariosDeFaltantes,
}
