import type { ComponentProps } from 'react'
import { Chip } from '@/shared/ui/Chip'
import type { Batea } from '../api/trasladosApi'

const ESTADOS: Record<
  Batea['estado'],
  { texto: string; tone: NonNullable<ComponentProps<typeof Chip>['tone']> }
> = {
  armada: { texto: 'Armada', tone: 'warning' },
  en_viaje: { texto: 'En viaje', tone: 'info' },
  terminada: { texto: 'Llegó', tone: 'success' },
  cancelada: { texto: 'Cancelada', tone: 'muted' },
}

export function EstadoDeLaBatea({ estado }: { estado: Batea['estado'] }) {
  const { texto, tone } = ESTADOS[estado]
  return <Chip tone={tone}>{texto}</Chip>
}
