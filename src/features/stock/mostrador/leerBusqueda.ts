import type { FiltrosDelMostrador, Opcion, OpcionesDelMostrador } from '../api/stockApi'

const ES_OBLEA = /^(?:[a-z]{1,3}\d{5,}|\d{7,})$/
const ES_ANIO = /^(?:19|20)\d\d$/

export const normalizar = (texto: string): string =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

export interface BusquedaLeida {
  filtros: FiltrosDelMostrador
  /** Las piezas que coinciden cuando hay más de una: la persona dice cuál. */
  piezasPosibles: readonly Opcion[]
  /** Lo que se escribió y no se reconoce: se dice, nunca se ignora callado. */
  sinReconocer: string
}

/**
 * Entiende lo que se escribe de corrido en el mostrador: «puerta delantera izquierda amarok 2016».
 * Un número solo es un RP; con otras palabras, uno de 4 cifras que empieza en 19 o 20 es el año.
 */
export function leerBusqueda(texto: string, opciones: OpcionesDelMostrador): BusquedaLeida {
  const limpio = normalizar(texto)
  const nada = { piezasPosibles: [], sinReconocer: '' }
  if (ES_OBLEA.test(limpio.replace(/[\s.-]/g, ''))) {
    return { ...nada, filtros: { oblea: texto.trim() } }
  }
  const soloRp = /^(?:rp )?(\d{1,6})$/.exec(limpio)?.[1]
  if (soloRp !== undefined) return { ...nada, filtros: { rp: soloRp } }

  const filtros: FiltrosDelMostrador = {}
  let resto = limpio
  const modelo = masLargo(opciones.modelos, resto)
  if (modelo !== undefined) {
    filtros.modelo_id = String(modelo.id)
    filtros.marca_id = String(modelo.marca_id)
    resto = sacar(resto, modelo.nombre)
  }
  const marca = masLargo(opciones.marcas, resto)
  if (marca !== undefined) {
    if (modelo === undefined) filtros.marca_id = String(marca.id)
    resto = sacar(resto, marca.nombre)
  }
  const palabras = resto.split(' ').filter((palabra) => palabra !== '')
  const anio = palabras.find((palabra) => ES_ANIO.test(palabra))
  if (anio !== undefined) filtros.anio = anio
  const deLaPieza = palabras.filter((palabra) => palabra !== anio)
  if (deLaPieza.length === 0) return { ...nada, filtros }

  const posibles = opciones.piezas.filter(({ nombre }) => {
    const nombreLimpio = normalizar(nombre)
    return deLaPieza.every((palabra) => nombreLimpio.includes(palabra))
  })
  const buscada = deLaPieza.join(' ')
  const pieza =
    posibles.length === 1
      ? posibles[0]
      : posibles.find(({ nombre }) => normalizar(nombre) === buscada)
  if (pieza !== undefined) {
    return { ...nada, filtros: { ...filtros, pieza_catalogo_id: String(pieza.id) } }
  }
  return {
    filtros,
    piezasPosibles: posibles,
    sinReconocer: posibles.length === 0 ? buscada : '',
  }
}

/** La opción de nombre más largo que está escrita entera («Gol Trend» antes que «Gol»). */
function masLargo<TOpcion extends Opcion>(
  opciones: readonly TOpcion[],
  texto: string,
): TOpcion | undefined {
  return opciones
    .filter(({ nombre }) => ` ${texto} `.includes(` ${normalizar(nombre)} `))
    .reduce<TOpcion | undefined>(
      (mejor, una) =>
        mejor === undefined || una.nombre.length > mejor.nombre.length ? una : mejor,
      undefined,
    )
}

const sacar = (texto: string, nombre: string): string =>
  ` ${texto} `.replace(` ${normalizar(nombre)} `, ' ').trim()
