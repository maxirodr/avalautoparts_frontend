import { z } from 'zod'
import { centavosDe } from '@/shared/format/dinero'
import type { SelectOption } from '@/shared/ui/SelectField'
import type { Valor } from '../api/casos08Api'

/** Un campo de una carga. Todas las del 08 son iguales por dentro: unos datos, su fecha y su comprobante. */
export interface Campo {
  nombre: string
  label: string
  tipo: 'texto' | 'fecha' | 'importe' | 'lista' | 'archivo'
  opcional?: boolean
  opciones?: readonly SelectOption[]
  /** Con qué valor abre. */
  inicial?: string
  largo?: number
  hint?: string
  /** Se pide solo si otro campo tiene ese valor. */
  siempreQue?: { campo: string; vale: string }
}

export const FECHA: Campo = { nombre: 'fecha', label: 'Fecha', tipo: 'fecha' }
export const COMPROBANTE: Campo = {
  nombre: 'comprobante',
  label: 'Comprobante (PDF o foto)',
  tipo: 'archivo',
}

/** Quién puede cobrar la patente. */
export const ENTES: readonly SelectOption[] = [
  { value: 'provincia', label: 'Provincia' },
  { value: 'municipio', label: 'Municipalidad' },
]

export type ValoresDelForm = Record<string, unknown>

export const sePide = ({ siempreQue }: Campo, valores: ValoresDelForm) =>
  siempreQue === undefined || valores[siempreQue.campo] === siempreQue.vale

const FALTA: Record<Campo['tipo'], string> = {
  texto: 'Completá este dato.',
  fecha: 'Cargá la fecha.',
  importe: 'Escribí el importe así: 320.000,50',
  lista: 'Elegí una opción.',
  archivo: 'Adjuntá el comprobante.',
}

/** Lo escrito, ya con su tipo; `undefined` si falta o no se entiende. */
function leer(campo: Campo, escrito: unknown): Valor | undefined {
  if (campo.tipo === 'archivo') {
    const archivo = escrito instanceof FileList ? escrito.item(0) : null
    return archivo ?? (campo.opcional === true ? null : undefined)
  }
  const texto = typeof escrito === 'string' ? escrito.trim() : ''
  if (texto === '') return campo.opcional === true ? null : undefined
  return campo.tipo === 'importe' ? (centavosDe(texto) ?? undefined) : texto
}

/** El esquema de FORMA de una carga: qué falta y en qué campo. Las reglas las decide el servidor. */
export const esquemaDe = (campos: readonly Campo[]) =>
  z.record(z.string(), z.unknown()).transform((escritos, contexto) => {
    const valores: Record<string, Valor> = {}
    for (const campo of campos) {
      if (!sePide(campo, escritos)) continue
      const valor = leer(campo, escritos[campo.nombre])
      if (valor === undefined) {
        contexto.addIssue({ code: 'custom', path: [campo.nombre], message: FALTA[campo.tipo] })
      } else {
        valores[campo.nombre] = valor
      }
    }
    return valores
  })
