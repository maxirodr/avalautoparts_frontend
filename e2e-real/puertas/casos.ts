import type { Escenarios } from '../../scripts/puerta/escenario.ts'
import { companias } from './casos/companias.ts'
import { excepciones } from './casos/excepciones.ts'
import { ficha } from './casos/ficha.ts'
import { pagos } from './casos/pagos.ts'
import { traslados } from './casos/traslados.ts'

/** Qué hace cada acción de docs/qa/puertas/esperado/casos.json y cómo se comprueba. */
export const escenarios: Escenarios = {
  ...ficha,
  ...excepciones,
  ...companias,
  ...traslados,
  ...pagos,
}
