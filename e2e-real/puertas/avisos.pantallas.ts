import type { Pantallas } from '../../scripts/puerta/pantalla.ts'
import { bandeja } from './avisos/pantallas/bandeja.ts'
import { configurar } from './avisos/pantallas/configurar.ts'

/** Dónde se hace cada acción de Avisos en el sistema, y con qué. */
export const pantallas: Pantallas = { ...bandeja, ...configurar }
