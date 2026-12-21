import type { SelectOption } from '@/shared/ui/SelectField'
import type { Item, Opcion } from '../api/comunes'

export const deItems = (items: readonly Item[] = []): SelectOption[] =>
  items.map(({ id, nombre }) => ({ value: String(id), label: nombre }))

export const deOpciones = (opciones: readonly Opcion[] = []): SelectOption[] =>
  opciones.map(({ valor, etiqueta }) => ({ value: valor, label: etiqueta }))
