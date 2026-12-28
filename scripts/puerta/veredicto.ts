import type { Permiso } from './esperado.ts'

/** Filas que esta entrega no tiene, cada una por su razón: se muestran con la cita y no cuentan. */
export const NO_CUENTAN = [
  // Llega con otra entrega del backlog.
  'de otra entrega',
  // Ninguna entrega la tiene: la deja afuera el backlog o una decisión (DH-31).
  'fuera de esta entrega',
  // Ningún módulo de esta entrega declara una acción opcional (DH-32).
  'sin acción opcional en esta entrega',
] as const
export type EstadoQueNoCuenta = (typeof NO_CUENTAN)[number]

/** Por qué una fila no cuenta, con la cita que lo dice. */
export interface NoCuenta {
  noCuenta: EstadoQueNoCuenta
  porque: string
}

export const ESTADOS = [
  'hizo',
  'rechazado',
  'frenado por regla',
  'vacio',
  'solo lo propio',
  'oculto',
  'falla',
  'sin probar',
  'sin definir',
  // Solo en pantallas: puede leerlo, pero ninguna pantalla suya lo usa. Vale si la llamada pasó.
  'sin pantalla',
  // Lo que esta entrega no tiene, con su cita: no suma ni resta para el verde.
  ...NO_CUENTAN,
] as const
export type Estado = (typeof ESTADOS)[number]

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
  /** Para «oculto»: cómo le fue al lado de un id que no existe, pedido en la misma celda. */
  oculto: Comparacion | undefined
}

export interface Comparacion {
  /** null si el código y el cuerpo son idénticos a los del id que no existe; si no, en qué difieren. */
  diferencia: string | null
  /** El recurso ajeno quedó igual en la base. */
  quedoIgual: boolean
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

function juzgarOculto({ llamadas, oculto, tuvoEfecto }: Intento, vistos: string) {
  if (oculto === undefined) {
    return falla(
      'lo esperado dice «oculto» y el escenario no pidió un id que no existe para comparar',
    )
  }
  if (tuvoEfecto || !oculto.quedoIgual) return falla(`${vistos} y mostró o cambió lo ajeno`)
  if (oculto.diferencia !== null) {
    return falla(`no responde igual que a un id que no existe: ${oculto.diferencia}`)
  }
  return llamadas.every(({ codigo }) => codigo === 404)
    ? bien('oculto')
    : falla(`${vistos}, igual que a un id que no existe, y lo esperado pide 404`)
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
  if (esperado === 'oculto') return juzgarOculto(intento, vistos)
  if (tuvoEfecto) return falla(`no tenía que poder: ${vistos} y tuvo efecto`)
  if (esperado === 'regla') return juzgarRegla(intento, vistos)
  if (esperado === 'vacio') {
    return llamadas.every(({ codigo, sinDatos }) => codigo === 200 && sinDatos)
      ? bien('vacio')
      : falla(`tenía que venir vacío y ${vistos}, con datos o con error`)
  }
  return juzgarRechazo(intento, vistos)
}
