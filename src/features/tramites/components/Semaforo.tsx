import { Chip } from '@/shared/ui/Chip'
import type { z } from 'zod'
import type { semaforoSchema } from '../api/comunes'

type Color = z.infer<typeof semaforoSchema>

const TONO = { rojo: 'danger', blanco: 'muted', azul: 'info' } as const

/** El mismo semáforo que usan hoy (§6.3), con la palabra que elijan para cada color. */
export function Semaforo({ color, etiqueta }: { color: Color; etiqueta: string }) {
  return <Chip tone={TONO[color]}>{etiqueta}</Chip>
}
