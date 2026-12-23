import type { ObleasQueLlegaron } from '../api/obleasApi'

/** De lo tipeado a lo que espera el servidor: la serie, o la lista sin renglones vacíos. */
export function loQueLlego(
  enSerie: boolean,
  campos: { desde: string; hasta: string; numeros: string },
): ObleasQueLlegaron {
  if (enSerie) return { desde: campos.desde.trim(), hasta: campos.hasta.trim() }
  return {
    numeros: campos.numeros
      .split(/[\n,;]+/)
      .map((numero) => numero.trim())
      .filter((numero) => numero !== ''),
  }
}

/** Lo mínimo para mandarlo. Si los números están bien lo contesta el servidor. */
export function loQueFalta(
  enSerie: boolean,
  campos: { fecha: string; desde: string; hasta: string; numeros: string },
): string | null {
  if (campos.fecha === '') return 'Elegí qué día llegaron.'
  const completa = enSerie
    ? campos.desde.trim() !== '' && campos.hasta.trim() !== ''
    : campos.numeros.trim() !== ''
  return completa ? null : 'Cargá los números de las obleas que llegaron.'
}
