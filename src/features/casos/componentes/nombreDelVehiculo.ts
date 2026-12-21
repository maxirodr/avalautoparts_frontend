interface PartesDelVehiculo {
  marca: string | null
  modelo: string | null
  submodelo?: string | null
}

export function nombreDelVehiculo({ marca, modelo, submodelo = null }: PartesDelVehiculo): string {
  const nombre = [marca, modelo, submodelo].filter((parte) => parte !== null).join(' ')
  return nombre === '' ? 'Sin marca ni modelo' : nombre
}

/** El RP con el que se conoce al vehículo; hasta completar el alta todavía no tiene. */
export const rpDelCaso = (rp: number | null) => (rp === null ? 'Sin RP' : String(rp))

interface Vehiculo extends PartesDelVehiculo {
  dominio: string | null
  anio: number | null
}

/** «Marca Modelo 2019 · ZZ999ZZ», para reconocerlo en una lista. */
export const vehiculoEnUnRenglon = ({ dominio, anio, ...partes }: Vehiculo): string =>
  [[nombreDelVehiculo(partes), anio].filter(Boolean).join(' '), dominio].filter(Boolean).join(' · ')
