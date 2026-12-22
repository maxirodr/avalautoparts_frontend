import { centavosDe, importeEditable, pesos } from '@/shared/format/dinero'
import type { Parametro, ValorDeParametro } from './parametrosApi'

const PUNTOS_POR_CIENTO = 100

/** Los códigos que viajan en una lista, como se le dicen a una persona. */
const EN_PALABRAS: Record<string, string> = {
  baja_04d: '04D',
  baja_04c: '04C',
  baja_04cam: '04CAM',
  formulario_08: '08',
  transferencia: 'Transferencia',
  tarjetas: 'Tarjetas',
  cheques: 'Cheques',
  mercado_pago: 'Mercado Pago',
}

function enDias(cantidad: number, habiles = false): string {
  const dias = cantidad === 1 ? 'día' : 'días'
  if (!habiles) return `${cantidad} ${dias}`
  return `${cantidad} ${dias} ${cantidad === 1 ? 'hábil' : 'hábiles'}`
}

/** El valor como se lee; `null` si nadie lo definió todavía. */
export function valorEnPalabras(parametro: Parametro): string | null {
  if (parametro.valor === null) return null
  switch (parametro.tipo) {
    case 'dinero':
      return pesos(parametro.valor)
    case 'dias':
      return enDias(parametro.valor)
    case 'dias_habiles':
      return enDias(parametro.valor, true)
    case 'porcentaje':
      return `${(parametro.valor / PUNTOS_POR_CIENTO).toLocaleString('es-AR')} %`
    case 'booleano':
      return parametro.valor ? 'Sí' : 'No'
    case 'lista':
      return parametro.valor.map((uno) => EN_PALABRAS[uno] ?? String(uno)).join(', ')
    default:
      return String(parametro.valor)
  }
}

/** Las listas de palabras las usa el sistema por dentro: se muestran, no se escriben a mano. */
export const seEdita = ({ tipo, valor }: Parametro) =>
  tipo !== 'lista' || (valor ?? []).every((uno) => typeof uno === 'number')

export function comoSeEscribe(parametro: Parametro): string {
  if (parametro.valor === null) return ''
  switch (parametro.tipo) {
    case 'dinero':
      return importeEditable(parametro.valor)
    case 'porcentaje':
      return String(parametro.valor / PUNTOS_POR_CIENTO).replace('.', ',')
    case 'booleano':
      return parametro.valor ? 'si' : 'no'
    case 'lista':
      return parametro.valor.join(', ')
    default:
      return String(parametro.valor)
  }
}

const ENTERO = /^\d{1,9}$/

/** Lo escrito, con el tipo del parámetro; `null` si no se entiende. Los límites los pone el servidor. */
export function leerValor(tipo: Parametro['tipo'], escrito: string): ValorDeParametro | null {
  const texto = escrito.trim()
  switch (tipo) {
    case 'dinero':
      return centavosDe(texto)
    case 'porcentaje':
      return /^\d{1,3}([.,]\d{1,2})?$/.test(texto)
        ? Math.round(Number(texto.replace(',', '.')) * PUNTOS_POR_CIENTO)
        : null
    case 'booleano':
      return texto === '' ? null : texto === 'si'
    case 'hora':
      return /^\d{2}:\d{2}$/.test(texto) ? texto : null
    case 'lista': {
      const partes = texto.split(',').map((parte) => parte.trim())
      return partes.every((parte) => ENTERO.test(parte)) ? partes.map(Number) : null
    }
    default:
      return ENTERO.test(texto) ? Number(texto) : null
  }
}
