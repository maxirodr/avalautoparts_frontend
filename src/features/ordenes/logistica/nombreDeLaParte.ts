import type { UnidadEnLogistica } from '../api/logisticaApi'

/** El vehículo partido se nombra por parte; el entero no lleva aclaración. */
export const nombreDeLaParte = ({ parte }: Pick<UnidadEnLogistica, 'parte'>): string | null =>
  parte === null ? null : parte === 'chasis' ? 'Chasis' : 'Cabina'
