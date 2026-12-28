import { useLocation } from 'react-router'
import { z } from 'zod'

const avisoSchema = z.object({ aviso: z.string(), problema: z.string().nullable() })
export type AvisoDePantalla = z.infer<typeof avisoSchema>

/** Lo que se le cuenta a la persona en la pantalla a la que llega después de guardar. */
export function useAvisoDePantalla(): AvisoDePantalla | null {
  const leido = avisoSchema.safeParse(useLocation().state)
  return leido.success ? leido.data : null
}
