interface Nombrable {
  rp: number | null
  dominio: string | null
  marca: string | null
  modelo: string | null
}

/** «RP 4005» o, si todavía no tiene, «Sin RP». */
export const rpDe = ({ rp }: Nombrable): string => (rp === null ? 'Sin RP' : `RP ${String(rp)}`)

/** «ZZ999ZZ · Volkswagen Amarok», sin lo que falta. */
export const queVehiculoEs = ({ dominio, marca, modelo }: Nombrable): string =>
  [dominio, [marca, modelo].filter((dato) => dato !== null).join(' ')]
    .filter((dato) => dato !== null && dato !== '')
    .join(' · ')
