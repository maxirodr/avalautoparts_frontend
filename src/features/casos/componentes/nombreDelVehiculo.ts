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

interface VehiculoDeLaFicha {
  marca: { nombre: string } | null
  modelo: { nombre: string } | null
  submodelo: string | null
  anio: number | null
}

/** «Marca Modelo 2019», para los papeles del caso. */
export function vehiculoConAnio(vehiculo: VehiculoDeLaFicha | null): string | null {
  if (vehiculo === null) return null
  const { marca, modelo, submodelo, anio } = vehiculo
  const nombre = nombreDelVehiculo({
    marca: marca?.nombre ?? null,
    modelo: modelo?.nombre ?? null,
    submodelo,
  })
  return anio === null ? nombre : `${nombre} ${anio}`
}
