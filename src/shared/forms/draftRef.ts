import { createContext, use } from 'react'

/**
 * Un borrador es de UNA persona (ADR-006): en las PC y celulares compartidos nunca aparece ni se
 * envía lo de otro usuario. La clave local es `borrador:{userId}:{tipo}:{clave}`.
 */
export interface DraftRef {
  userId: string
  /** Qué carga es (`alta_caso`, `recepcion`): `[a-z0-9_]{1,40}`, igual que el backend. */
  tipo: string
  /** Cuál de esas cargas (`nuevo`, el uuid del caso): `[A-Za-z0-9_-]{1,64}`. */
  clave: string
}

const TIPO_PATTERN = /^[a-z0-9_]{1,40}$/
const CLAVE_PATTERN = /^[A-Za-z0-9_-]{1,64}$/
const STORAGE_PREFIX = 'aval:borrador:'

export function assertValidDraftRef({ tipo, clave }: DraftRef): void {
  if (!TIPO_PATTERN.test(tipo)) throw new Error(`Tipo de borrador inválido: "${tipo}".`)
  if (!CLAVE_PATTERN.test(clave)) throw new Error(`Clave de borrador inválida: "${clave}".`)
}

export function draftStorageKey(ref: DraftRef): string {
  assertValidDraftRef(ref)
  return `${STORAGE_PREFIX}${ref.userId}:${ref.tipo}:${ref.clave}`
}

export function userDraftPrefix(userId: string): string {
  return `${STORAGE_PREFIX}${userId}:`
}

/** Lee una clave local de vuelta a su `DraftRef`, o `null` si no es un borrador de `userId`. */
export function draftRefFromStorageKey(userId: string, storageKey: string): DraftRef | null {
  const prefix = userDraftPrefix(userId)
  if (!storageKey.startsWith(prefix)) return null
  const [tipo, clave, ...rest] = storageKey.slice(prefix.length).split(':')
  if (tipo === undefined || clave === undefined || rest.length > 0) return null
  if (!TIPO_PATTERN.test(tipo) || !CLAVE_PATTERN.test(clave)) return null
  return { userId, tipo, clave }
}

/** Dueño de los borradores: el usuario con sesión abierta (lo provee Identidad). */
export const DraftOwnerContext = createContext<string | null>(null)

export function useDraftOwner(): string | null {
  return use(DraftOwnerContext)
}

/** El `DraftRef` del usuario actual, o `null` si no hay sesión (entonces no se guarda nada). */
export function useDraftRef(tipo: string, clave: string): DraftRef | null {
  const userId = useDraftOwner()
  return userId === null ? null : { userId, tipo, clave }
}
