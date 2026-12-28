import { z } from 'zod'
import type { CompaniaPedida, TramitadorPedido } from '../api/cambiosDeCompania'
import type { Compania, Tramitador } from '../api/companiasApi'

const opcional = (largo: number) =>
  z.string().trim().max(largo, `Puede tener hasta ${largo} letras.`)
/** Varios correos escritos uno por renglón (o separados por coma). */
export const correosDe = (texto: string) =>
  texto
    .split(/[\s,;]+/)
    .map((correo) => correo.trim())
    .filter((correo) => correo !== '')

export const correosSchema = z
  .string()
  .refine((texto) => correosDe(texto).every((correo) => z.email().safeParse(correo).success), {
    error: 'Uno de los correos no es válido.',
  })

export const companiaFormSchema = z.object({
  razon_social: opcional(160).min(1, 'Escribí la razón social de la compañía.'),
  cuit: opcional(20),
  emails: correosSchema,
  telefono: opcional(40),
  direccion: opcional(200),
  costo_04c: z.string(),
  activo: z.boolean(),
})
export type CompaniaDelForm = z.infer<typeof companiaFormSchema>

export const tramitadorFormSchema = z.object({
  nombre: opcional(120).min(1, 'Escribí el nombre del tramitador.'),
  email: z
    .string()
    .trim()
    .min(1, 'El tramitador necesita un correo: ahí le llegan los avisos.')
    .pipe(z.email('El correo no es válido.')),
  telefono: opcional(40),
  activo: z.boolean(),
})
export type TramitadorDelForm = z.infer<typeof tramitadorFormSchema>

const oNull = (texto: string) => (texto === '' ? null : texto)

export const valoresDeCompania = (compania: Compania | null): CompaniaDelForm => ({
  razon_social: compania?.razon_social ?? '',
  cuit: compania?.cuit ?? '',
  emails: (compania?.emails ?? []).join('\n'),
  telefono: compania?.telefono ?? '',
  direccion: compania?.direccion ?? '',
  costo_04c: compania?.costo_04c ?? '',
  activo: compania?.activo ?? true,
})

export const companiaPedida = (valores: CompaniaDelForm): CompaniaPedida => ({
  razon_social: valores.razon_social,
  cuit: oNull(valores.cuit),
  emails: correosDe(valores.emails),
  telefono: oNull(valores.telefono),
  direccion: oNull(valores.direccion),
  costo_04c: oNull(valores.costo_04c),
  activo: valores.activo,
})

export const valoresDeTramitador = (tramitador: Tramitador | null): TramitadorDelForm => ({
  nombre: tramitador?.nombre ?? '',
  email: tramitador?.email ?? '',
  telefono: tramitador?.telefono ?? '',
  activo: tramitador?.activo ?? true,
})

export const tramitadorPedido = ({
  telefono,
  ...valores
}: TramitadorDelForm): TramitadorPedido => ({
  ...valores,
  telefono: oNull(telefono),
})
