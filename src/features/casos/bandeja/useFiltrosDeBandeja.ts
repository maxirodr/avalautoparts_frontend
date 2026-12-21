import { useSearchParams } from 'react-router'
import type { FiltrosDeCasos } from '../api/casosApi'

type FiltroDeTexto = Exclude<keyof FiltrosDeCasos, 'page'>
const PAGINA = 'pagina'

/** Los filtros viven en la dirección: al volver de una ficha la bandeja queda como estaba. */
export function useFiltrosDeBandeja() {
  const [params, setParams] = useSearchParams()
  const texto = (nombre: FiltroDeTexto) => params.get(nombre) ?? ''
  const pagina = Number(params.get(PAGINA))
  const filtros: FiltrosDeCasos = {
    estado: texto('estado'),
    movimiento: texto('movimiento'),
    tipo_caso: texto('tipo_caso'),
    estado_pago: texto('estado_pago'),
    compania: texto('compania'),
    ubicacion: texto('ubicacion'),
    complicado: texto('complicado'),
    sin_factura: texto('sin_factura'),
    buscar: texto('buscar'),
    page: Number.isInteger(pagina) && pagina > 0 ? pagina : 1,
  }

  /** Cambia filtros y vuelve a la primera página. */
  const filtrar = (cambios: Partial<Record<FiltroDeTexto, string>>) => {
    setParams(
      (actuales) => {
        const nuevos = new URLSearchParams(actuales)
        for (const [nombre, valor] of Object.entries(cambios)) {
          if (valor === '') nuevos.delete(nombre)
          else nuevos.set(nombre, valor)
        }
        nuevos.delete(PAGINA)
        return nuevos
      },
      { replace: true },
    )
  }
  const irAPagina = (page: number) => {
    setParams((actuales) => {
      const nuevos = new URLSearchParams(actuales)
      nuevos.set(PAGINA, String(page))
      return nuevos
    })
  }
  return { filtros, filtrar, irAPagina }
}
