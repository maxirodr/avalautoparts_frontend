import type { Escenarios } from '../../scripts/puerta/escenario.ts'
import { escenariosDelCatalogo } from './tramites/catalogo.ts'
import { pasosDeLaFicha } from './tramites/ficha.ts'
import { escenariosDeObleas } from './tramites/obleas.ts'
import { planillas } from './tramites/planillas.ts'
import { reiterativo } from './tramites/reiterativo.ts'
import { seguimiento } from './tramites/seguimiento.ts'

/** Qué hace cada acción de docs/qa/puertas/esperado/tramites.json y cómo se comprueba. */
export const escenarios: Escenarios = {
  ...seguimiento,
  ...pasosDeLaFicha,
  ...reiterativo,
  ...planillas,
  ...escenariosDelCatalogo,
  ...escenariosDeObleas,
}
