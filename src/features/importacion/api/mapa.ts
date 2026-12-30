import { z } from 'zod'

/** PHP manda `[]` cuando un mapa está vacío. */
export const mapaDe = <T>(valor: z.ZodType<T>) =>
  z.union([
    z.record(z.string(), valor),
    z.array(z.never()).transform((): Record<string, T> => ({})),
  ])
