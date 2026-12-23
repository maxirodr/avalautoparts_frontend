import type { Pantallas } from '../../scripts/puerta/pantalla.ts'
import { pantallasDeLaFicha } from './tramites/pantallas/ficha.ts'
import { pantallasDeListados } from './tramites/pantallas/listados.ts'

/** Dónde se hace cada acción de Trámites en el sistema, y con qué. */
export const pantallas: Pantallas = { ...pantallasDeListados, ...pantallasDeLaFicha }
