import { z } from 'zod'
import type { DatosDeEquivalencia, Equivalencia } from './equivalenciasApi'

const anio = z
  .string()
  .trim()
  .regex(/^\d{4}$/, 'Poné el año con cuatro números.')
  .refine((valor) => Number(valor) >= 1900 && Number(valor) <= 2100, 'Ese año no es válido.')

/** Forma del código, con los límites del servidor. Que el rango y el código sirvan lo decide el servidor. */
export const esquemaDeEquivalencia = z.object({
  codigo: z
    .string()
    .trim()
    .min(1, 'Escribí el código de equivalencia.')
    .max(20, 'El código puede tener hasta 20 caracteres.'),
  pieza_catalogo_id: z.string().min(1, 'Elegí la pieza del catálogo.'),
  descripcion: z.string().trim().max(255, 'La descripción puede tener hasta 255 caracteres.'),
  modelos: z
    .array(
      z.object({
        modelo_id: z.string().min(1, 'Elegí el modelo.'),
        anio_desde: anio,
        anio_hasta: anio,
        nota: z.string().trim().max(255, 'La nota puede tener hasta 255 caracteres.'),
      }),
    )
    .min(1, 'Cargá al menos un modelo al que le sirve la pieza.'),
})
export type FormDeEquivalencia = z.output<typeof esquemaDeEquivalencia>

export const MODELO_VACIO = { modelo_id: '', anio_desde: '', anio_hasta: '', nota: '' }

export const valoresDe = (equivalencia: Equivalencia | null): FormDeEquivalencia =>
  equivalencia === null
    ? { codigo: '', pieza_catalogo_id: '', descripcion: '', modelos: [MODELO_VACIO] }
    : {
        codigo: equivalencia.codigo,
        pieza_catalogo_id: String(equivalencia.pieza.id),
        descripcion: equivalencia.descripcion ?? '',
        modelos: equivalencia.modelos.map((modelo) => ({
          modelo_id: String(modelo.modelo_id),
          anio_desde: String(modelo.anio_desde),
          anio_hasta: String(modelo.anio_hasta),
          nota: modelo.nota ?? '',
        })),
      }

export const paraElServidor = (form: FormDeEquivalencia): DatosDeEquivalencia => ({
  codigo: form.codigo,
  pieza_catalogo_id: Number(form.pieza_catalogo_id),
  descripcion: form.descripcion === '' ? null : form.descripcion,
  modelos: form.modelos.map((modelo) => ({
    modelo_id: Number(modelo.modelo_id),
    anio_desde: Number(modelo.anio_desde),
    anio_hasta: Number(modelo.anio_hasta),
    nota: modelo.nota === '' ? null : modelo.nota,
  })),
})

/** Los campos que el servidor puede señalar, renglón por renglón. */
export const camposDe = (renglones: number) => [
  'codigo' as const,
  'pieza_catalogo_id' as const,
  'descripcion' as const,
  'modelos' as const,
  ...Array.from({ length: renglones }, (_, i) => [
    `modelos.${i}.modelo_id` as const,
    `modelos.${i}.anio_desde` as const,
    `modelos.${i}.anio_hasta` as const,
    `modelos.${i}.nota` as const,
  ]).flat(),
]

/** «2010 a 2016», o un solo año. */
export const rangoDeAnios = ({
  anio_desde,
  anio_hasta,
}: {
  anio_desde: number
  anio_hasta: number
}) => (anio_desde === anio_hasta ? String(anio_desde) : `${anio_desde} a ${anio_hasta}`)
