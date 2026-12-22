/** Deja guardada la semilla, si falta: así varios runners la cargan en vez de sembrar cada uno. */
import { resolve } from 'node:path'
import { prepareBackend } from './backend.ts'
import { readConfig } from './config.ts'
import { faltaLaSemilla } from './semilla.ts'

const frontendDir = resolve(import.meta.dirname, '..', '..')
const config = await readConfig(frontendDir)
if (faltaLaSemilla(config, frontendDir)) prepareBackend(config)
