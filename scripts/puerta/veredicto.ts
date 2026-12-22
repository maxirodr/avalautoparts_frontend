import type { Permiso } from './esperado.ts'

export type Estado =
  | 'hizo'
  | 'rechazado'
  | 'frenado por regla'
  | 'vacio'
  | 'solo lo propio'
  | 'falla'
  | 'contradicción 404'
  | 'sin probar'
  | 'sin definir'

export interface Celda {
  accion: string
  usuario: string
  esperado: Permiso
  estado: Estado
  /** Qué pasó, para las que no están en verde. */
  detalle: string | null
}

export interface Llamada {
  codigo: number
  /** El código de la regla que la frenó (`errors.regla`), si vino. */
  regla: string | null
  /** Salió bien y no trajo nada: `data` vacío. */
  sinDatos: boolean
}

export interface Intento {
  esperado: Exclude<Permiso, 'sin definir'>
  llamadas: Llamada[]
  /** Comprobado aparte: el cambio quedó hecho o la respuesta trajo los datos. */
  tuvoEfecto: boolean
  /** Con la sesión abierta, un 401 es una sesión caída y no un permiso denegado. */
  conSesion: boolean
  /** La regla que nombra la fila de lo esperado. */
  regla: string | undefined
  /** Los códigos que la fila acepta para «propio». */
  respuestas: number[] | undefined
  /** El escenario puso antes algo de otra persona y miró que siguiera igual. */
  conAjeno: boolean
}

export type Veredicto = Pick<Celda, 'estado' | 'detalle'>

const falla = (detalle: string): Veredicto => ({ estado: 'falla', detalle })
const bien = (estado: Estado): Veredicto => ({ estado, detalle: null })

const describir = ({ codigo, regla }: Llamada): string =>
  regla === null ? String(codigo) : `${codigo} (${regla})`

function juzgarRechazo({ llamadas, conSesion }: Intento, vistos: string): Veredicto {
  if (llamadas.every(({ codigo }) => codigo === 403 || (codigo === 401 && !conSesion))) {
    return bien('rechazado')
  }
  if (llamadas.every(({ codigo }) => codigo === 403 || codigo === 401)) {
    return falla('respondió 401 con la sesión abierta: la sesión se cayó, no es un rechazo')
  }
  if (llamadas.every(({ codigo }) => codigo === 404)) {
    return {
      estado: 'contradicción 404',
      detalle: 'respondió 404: seguridad.md §3 lo pide para lo ajeno y lo esperado pide 401 o 403',
    }
  }
  return falla(`no tenía que poder: ${vistos}, que no es un rechazo por permiso`)
}

function juzgarRegla({ llamadas, regla }: Intento, vistos: string): Veredicto {
  if (regla === undefined) {
    return falla('lo esperado dice «regla» y la fila no nombra cuál: hay que corregir lo esperado')
  }
  return llamadas.every((llamada) => llamada.codigo === 422 && llamada.regla === regla)
    ? bien('frenado por regla')
    : falla(`la tenía que frenar la regla «${regla}» y ${vistos}`)
}

function juzgarPropio({ llamadas, respuestas, conAjeno, tuvoEfecto }: Intento, vistos: string) {
  if (respuestas === undefined) {
    return falla('lo esperado dice «propio» y la fila no trae «respuestas»: hay que corregirlo')
  }
  if (!conAjeno) return falla('el escenario no puso antes lo de otra persona: no prueba nada')
  if (tuvoEfecto) return falla(`${vistos} y mostró o cambió lo de otra persona`)
  return llamadas.every(({ codigo }) => respuestas.includes(codigo))
    ? bien('solo lo propio')
    : falla(`${vistos} y se aceptaba ${respuestas.join(' o ')}`)
}

export function juzgar(intento: Intento): Veredicto {
  const { esperado, llamadas, tuvoEfecto } = intento
  const vistos = `respondió ${llamadas.map(describir).join(', ')}`
  if (llamadas.length === 0) {
    return { estado: 'sin probar', detalle: 'el escenario no llamó a nada' }
  }
  if (esperado === 'si') {
    if (!llamadas.every(({ codigo }) => codigo >= 200 && codigo < 300)) {
      return falla(`tenía que poder y ${vistos}`)
    }
    return tuvoEfecto ? bien('hizo') : falla(`${vistos}, pero el efecto no se comprobó`)
  }
  if (esperado === 'propio') return juzgarPropio(intento, vistos)
  if (tuvoEfecto) return falla(`no tenía que poder: ${vistos} y tuvo efecto`)
  if (esperado === 'regla') return juzgarRegla(intento, vistos)
  if (esperado === 'vacio') {
    return llamadas.every(({ codigo, sinDatos }) => codigo === 200 && sinDatos)
      ? bien('vacio')
      : falla(`tenía que venir vacío y ${vistos}, con datos o con error`)
  }
  return juzgarRechazo(intento, vistos)
}
