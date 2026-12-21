import type { PiezaDelCatalogo } from '../api/catalogoApi'

export const OPCIONES_DE_CUALES = [
  { value: 'pedidas', label: 'Las que se piden' },
  { value: 'no_pedidas', label: 'Las que no se piden' },
  { value: 'programadas', label: 'Con un cambio programado' },
] as const

const sinTildes = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

export function filtrarPiezas(
  piezas: readonly PiezaDelCatalogo[],
  buscar: string,
  cuales: string,
): PiezaDelCatalogo[] {
  const buscado = sinTildes(buscar.trim())
  return piezas.filter((pieza) => {
    if (cuales === 'pedidas' && !pieza.pedida) return false
    if (cuales === 'no_pedidas' && pieza.pedida) return false
    if (cuales === 'programadas' && pieza.cambio_programado === null) return false
    return sinTildes(`${pieza.codigo ?? ''} ${pieza.descripcion}`).includes(buscado)
  })
}
