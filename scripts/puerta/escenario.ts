import type { Cliente, Respuesta } from './cliente.ts'
import type { Mundo } from './mundo.ts'
import type { NoCuenta } from './veredicto.ts'

export interface Contexto {
  usuario: string
  /** El usuario en prueba, con su sesión (o sin ella si no puede entrar). */
  yo: Cliente
  /** false: no puede entrar al sistema, así que un 401 es el rechazo que corresponde. */
  conSesion: boolean
  mundo: Mundo
  /** Distinto en cada celda, para que los datos de una no se crucen con los de otra. */
  unico: string
}

interface Comun {
  /** Lo que hace el usuario. Tiene que pasar por todas las rutas de la acción. */
  hacer: () => Promise<Respuesta[]>
  /** Algo más que tiene que cumplir la respuesta: devuelve qué está mal, o null. */
  ademas?: (respuestas: Respuesta[]) => Promise<string | null>
  /** El escenario le corta la sesión a propósito: ahí el 401 es la respuesta que corresponde. */
  cortaLaSesion?: boolean
  /** Por qué hoy no se puede comprobar un «si». Los rechazos se prueban igual. */
  siNoSePuede?: string
  /** El «si» no cuenta en esta entrega, con la cita. Los rechazos se prueban igual. */
  siNoCuenta?: NoCuenta
  /** Un dato que se anota en la celda, salga como salga: no la cambia. */
  nota?: () => string
  /** Deja todo como estaba, cuando la acción toca algo que otra celda usa. */
  limpiar?: () => Promise<unknown>
  /** Para «oculto»: cómo pedir lo mismo con otro id, y el recurso ajeno como está en la base. */
  oculto?: Oculto
}

export interface Oculto {
  /** El id del recurso ajeno: el que usa `hacer`. */
  id: string
  /** Lo mismo que `hacer`, con el id que se le pase. */
  con: (id: string) => Promise<Respuesta[]>
  /** El recurso ajeno como está en la base. */
  foto: () => string
}

/** Cambia algo: `quedoHecho` lo comprueba por otro lado, antes (tiene que dar no) y después. */
export interface Cambio extends Comun {
  quedoHecho: () => Promise<boolean>
}

/** Solo mira: `trajo` compara la respuesta con datos que el escenario ya conoce. */
export interface Lectura extends Comun {
  trajo: (respuestas: Respuesta[]) => boolean | Promise<boolean>
}

/**
 * Lo de otra persona, con la misma clave: no se le tiene que mostrar ni cambiar. Antes de probar,
 * `foto` tiene que mostrar el contenido: si no, lo ajeno no estaba y no se prueba nada.
 */
export interface Ajeno extends Comun {
  ajeno: {
    /** Un texto que está solo en lo ajeno. */
    contenido: string
    /** Las filas ajenas como están en la base. */
    foto: () => string
  }
}

export type Prueba = Cambio | Lectura | Ajeno

/** Prepara datos propios y devuelve qué hacer y cómo comprobarlo. */
export type Escenario = (contexto: Contexto) => Promise<Prueba>

/** Una acción que hoy no se puede probar: queda "sin probar", con el motivo a la vista. */
export interface NoSePuede {
  sinProbar: string
}

export type Escenarios = Record<string, Escenario | NoSePuede | NoCuenta>
