import type { VehiculoConSugeridas } from './sugeridasApi'

type Identificable = Pick<VehiculoConSugeridas, 'rp' | 'dominio' | 'marca' | 'modelo' | 'anio'>

/** «RP 99001 · Volkswagen Amarok 2016 · ZZ999ZZ», con lo que se sepa. */
export const identidad = ({ rp, dominio, marca, modelo, anio }: Identificable): string =>
  [
    rp === null ? '' : `RP ${String(rp)}`,
    [marca, modelo, anio].filter((dato) => dato !== null).join(' '),
    dominio ?? '',
  ]
    .filter((dato) => dato !== '')
    .join(' · ')

export const cuantasPiezas = (cuantas: number) =>
  cuantas === 1 ? '1 pieza' : `${String(cuantas)} piezas`
