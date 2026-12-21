import { z } from 'zod'

const digitos = z
  .string()
  .trim()
  .regex(/^\d{0,5}$/, 'Escribí un número entero.')

/** Un entero que se puede dejar en blanco (`null`). */
export const enteroOpcional = digitos.transform((texto) => (texto === '' ? null : Number(texto)))

/** Lo que ya está guardado, listo para el campo. */
export const comoTexto = (numero: number | null): string => (numero === null ? '' : String(numero))
