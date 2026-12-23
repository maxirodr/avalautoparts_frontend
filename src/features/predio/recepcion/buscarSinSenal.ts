import type { VehiculoEsperado } from '../api/predioApi'

const limpiar = (texto: string) => texto.toUpperCase().replace(/[\s.-]+/g, '')

/** Entre los guardados en el celular: por patente, número de chasis o RP, como busca el servidor. */
export function buscarEntreEsperados(
  esperados: readonly VehiculoEsperado[],
  texto: string,
): VehiculoEsperado[] {
  const buscado = limpiar(texto)
  if (buscado === '') return []
  return esperados.filter(
    ({ dominio, numero_chasis, rp }) =>
      (dominio !== null && limpiar(dominio) === buscado) ||
      (numero_chasis !== null && limpiar(numero_chasis) === buscado) ||
      String(rp) === buscado,
  )
}
