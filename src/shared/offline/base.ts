import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

/** Una foto sacada en el celular: en bytes y no como Blob, que Safari a veces pierde al guardarlo. */
export interface FotoGuardada {
  bytes: ArrayBuffer
  mime: string
  nombre: string
}

export type EstadoDeEnvio =
  /** De una carga que todavía no se confirmó: no se manda ni se cuenta. */
  | 'en_curso'
  | 'pendiente'
  /** El servidor la rechazó: la persona corrige y reenvía, o la descarta. */
  | 'requiere_atencion'

/** Una acción cargada en este equipo. `id` es el uuid que viaja al servidor: reenviar no duplica. */
export interface Envio {
  id: string
  userId: string
  tipo: string
  /** Qué es, para la persona: «Recepción de AB123CD». */
  titulo: string
  path: string
  cuerpo: Record<string, unknown>
  foto: FotoGuardada | null
  /** Lo que se veía en la pantalla, para volver a abrirla y corregir si el servidor lo rechaza. */
  carga: unknown
  /** No se manda hasta que esa otra se haya enviado (la foto espera a su recepción). */
  dependeDe: string | null
  creadoAt: number
  intentos: number
  proximoIntentoAt: number
  estado: EstadoDeEnvio
  error: string | null
}

interface Respaldo {
  clave: string
  datos: unknown
  guardadoAt: number
}

interface EsquemaLocal extends DBSchema {
  envios: { key: string; value: Envio; indexes: { userId: string } }
  respaldos: { key: string; value: Respaldo }
}

let base: Promise<IDBPDatabase<EsquemaLocal>> | null = null

/** La base local del equipo. Todo lleva el usuario: lo de otra persona nunca se lee ni se manda. */
export function baseLocal(): Promise<IDBPDatabase<EsquemaLocal>> {
  base ??= openDB<EsquemaLocal>('aval', 1, {
    upgrade(db) {
      db.createObjectStore('envios', { keyPath: 'id' }).createIndex('userId', 'userId')
      db.createObjectStore('respaldos', { keyPath: 'clave' })
    },
    terminated() {
      base = null
    },
  }).catch((error: unknown) => {
    base = null
    throw error
  })
  return base
}
