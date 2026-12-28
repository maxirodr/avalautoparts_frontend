import { z } from 'zod'
import { centavosDe } from '@/shared/format/dinero'

/** Un importe obligatorio, ya en centavos. */
export const importeObligatorio = z
  .string()
  .trim()
  .transform((texto, contexto): number => {
    const centavos = centavosDe(texto)
    if (centavos !== null && centavos > 0) return centavos
    contexto.addIssue({ code: 'custom', message: 'Escribí el importe así: 320.000,50' })
    return z.NEVER
  })

export const fechaObligatoria = z.string().min(1, 'Cargá la fecha.')

export const ACEPTA_COMPROBANTE = 'application/pdf,image/jpeg,image/png'
