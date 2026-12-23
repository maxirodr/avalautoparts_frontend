import { baseLocal, type Envio, type FotoGuardada } from './base'

type Listener = () => void
const listeners = new Set<Listener>()

/** Avisa cuando cambia lo que hay para enviar. Devuelve la función para desuscribirse. */
export function alCambiarLaCola(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function avisar(): void {
  listeners.forEach((listener) => {
    listener()
  })
}

export interface NuevoEnvio {
  id: string
  userId: string
  tipo: string
  titulo: string
  path: string
  cuerpo?: Record<string, unknown>
  foto?: FotoGuardada
  carga?: unknown
  dependeDe?: string
  /** La carga todavía no se confirmó: se guarda pero no se manda. */
  enCurso?: boolean
}

export async function encolar(nuevo: NuevoEnvio): Promise<void> {
  const db = await baseLocal()
  await db.put('envios', {
    id: nuevo.id,
    userId: nuevo.userId,
    tipo: nuevo.tipo,
    titulo: nuevo.titulo,
    path: nuevo.path,
    cuerpo: nuevo.cuerpo ?? {},
    foto: nuevo.foto ?? null,
    carga: nuevo.carga ?? null,
    dependeDe: nuevo.dependeDe ?? null,
    creadoAt: Date.now(),
    intentos: 0,
    proximoIntentoAt: 0,
    estado: nuevo.enCurso === true ? 'en_curso' : 'pendiente',
    error: null,
  })
  avisar()
}

/** Lo de esta persona, en el orden en que lo cargó. */
export async function enviosDe(userId: string): Promise<Envio[]> {
  const envios = await (await baseLocal()).getAllFromIndex('envios', 'userId', userId)
  return envios.sort((a, b) => a.creadoAt - b.creadoAt)
}

export const sinEnviar = (envios: readonly Envio[]) =>
  envios.filter(({ estado }) => estado !== 'en_curso')

export async function cambiarEnvio(id: string, cambios: Partial<Envio>): Promise<void> {
  const db = await baseLocal()
  const tx = db.transaction('envios', 'readwrite')
  const actual = await tx.store.get(id)
  if (actual !== undefined) await tx.store.put({ ...actual, ...cambios })
  await tx.done
  avisar()
}

/** La persona lo corrigió o pidió reintentar: vuelve a la cola, para ya. */
export const reintentarEnvio = (id: string, cuerpo?: Record<string, unknown>) =>
  cambiarEnvio(id, {
    estado: 'pendiente',
    error: null,
    proximoIntentoAt: 0,
    ...(cuerpo === undefined ? {} : { cuerpo }),
  })

/** Confirma una carga: sus fotos dejan de estar en curso y salen detrás de ella. */
export async function confirmarDependientes(userId: string, id: string): Promise<void> {
  const db = await baseLocal()
  const tx = db.transaction('envios', 'readwrite')
  for (const envio of await tx.store.index('userId').getAll(userId)) {
    if (envio.dependeDe === id && envio.estado === 'en_curso') {
      await tx.store.put({ ...envio, estado: 'pendiente' })
    }
  }
  await tx.done
  avisar()
}

/** Borra lo que quedó de cargas abandonadas; `vigente` es la que se está haciendo ahora. */
export async function soltarEnCurso(userId: string, vigente: string): Promise<void> {
  const db = await baseLocal()
  const tx = db.transaction('envios', 'readwrite')
  for (const envio of await tx.store.index('userId').getAll(userId)) {
    if (envio.estado === 'en_curso' && envio.dependeDe !== vigente) await tx.store.delete(envio.id)
  }
  await tx.done
  avisar()
}

export async function quitarEnvio(id: string): Promise<void> {
  await (await baseLocal()).delete('envios', id)
  avisar()
}

/** Descartar es decisión de la persona: se va con todo lo que dependía de él. */
export async function descartarEnvio(userId: string, id: string): Promise<void> {
  const db = await baseLocal()
  const tx = db.transaction('envios', 'readwrite')
  for (const envio of await tx.store.index('userId').getAll(userId)) {
    if (envio.id === id || envio.dependeDe === id) await tx.store.delete(envio.id)
  }
  await tx.done
  avisar()
}
