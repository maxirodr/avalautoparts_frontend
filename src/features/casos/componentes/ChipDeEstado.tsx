import type { ComponentProps } from 'react'
import { Chip } from '@/shared/ui/Chip'
import type { EstadoConEtiqueta } from '../api/comunes'

type Tono = ComponentProps<typeof Chip>['tone']

/** Los colores que manda el servidor (los del semáforo que ya usan) y cómo se pintan acá. */
const TONOS: ReadonlyMap<string, Tono> = new Map([
  ['rojo', 'danger'],
  ['blanco', 'warning'],
  ['amarillo', 'warning'],
  ['azul', 'info'],
  ['verde', 'success'],
])

/** Un estado con la palabra que eligió el cliente. */
export function ChipDeEstado({ estado }: { estado: EstadoConEtiqueta }) {
  const tono = estado.color === null ? 'muted' : (TONOS.get(estado.color) ?? 'muted')
  return <Chip tone={tono}>{estado.etiqueta}</Chip>
}
