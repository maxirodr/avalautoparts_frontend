import { z } from 'zod'
import { NetworkError, SessionExpiredError } from '@/shared/api/apiErrors'
import { onSessionExpired } from '@/shared/api/sessionEvents'
import { perfilSchema, type Perfil } from '../api/perfilSchema'

const CLAVE = 'aval:perfil'
const VIGENCIA_MS = 12 * 60 * 60 * 1000
const guardadoSchema = z.object({ perfil: perfilSchema, guardadoAt: z.number() })

let deLaCopia: Perfil | null = null

/** Deja en el equipo quién tiene la sesión, para abrir la app sin señal (ADR-006 §1). */
export function recordarPerfil(perfil: Perfil): void {
  if (perfil === deLaCopia) return
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ perfil, guardadoAt: Date.now() }))
  } catch (error: unknown) {
    console.warn('No se pudo dejar la sesión lista para usar sin señal.', error)
  }
}

export function olvidarPerfil(): void {
  localStorage.removeItem(CLAVE)
}

function leerPerfil(): Perfil | null {
  const crudo = localStorage.getItem(CLAVE)
  if (crudo === null) return null
  try {
    const leido = guardadoSchema.safeParse(JSON.parse(crudo))
    if (!leido.success || Date.now() - leido.data.guardadoAt > VIGENCIA_MS) return null
    const { perfil } = leido.data
    const turno = perfil.turno_vence_at
    return turno !== null && Date.parse(turno) <= Date.now() ? null : perfil
  } catch {
    return null
  }
}

/**
 * Sin señal vale el último perfil, mientras dure su turno. Solo arma la pantalla: el servidor
 * vuelve a pedir la sesión y el permiso en cuanto algo se envía.
 */
export async function perfilConRespaldo(traer: () => Promise<Perfil>): Promise<Perfil> {
  try {
    return await traer()
  } catch (error: unknown) {
    if (error instanceof SessionExpiredError) olvidarPerfil()
    const copia = error instanceof NetworkError ? leerPerfil() : null
    if (copia === null) throw error
    deLaCopia = copia
    return copia
  }
}

onSessionExpired(olvidarPerfil)
