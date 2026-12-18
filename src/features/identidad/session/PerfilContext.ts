import { createContext, use } from 'react'
import type { Perfil } from '../api/perfilSchema'

/** El usuario con sesión abierta; `null` mientras no hay sesión. */
export const PerfilContext = createContext<Perfil | null>(null)

export function usePerfil(): Perfil | null {
  return use(PerfilContext)
}
