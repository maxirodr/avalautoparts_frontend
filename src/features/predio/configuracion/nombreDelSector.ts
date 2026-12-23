import type { Sector, Zona } from '../api/configuracionApi'

/** «D-2» o, la ubicación provisoria, su nombre. */
export const nombreDelSector = ({ letra }: Zona, { numero, nombre }: Sector): string =>
  numero === null ? (nombre ?? '') : `${letra}-${String(numero)}`
