import { ValidationError } from '@/shared/api/apiErrors'

/**
 * Lo que el servidor contestó y no va al lado de ningún campo de `campos`: la regla de negocio, la falta de señal
 * o el error de un campo que la pantalla no muestra. Nunca se reemplaza por un texto genérico.
 */
export function mensajeGeneral(
  error: Error | null,
  campos: readonly string[] = [],
): string | undefined {
  if (error === null) return undefined
  if (!(error instanceof ValidationError)) return error.message
  const sueltos = Object.entries(error.fieldErrors)
    .filter(([campo]) => !campos.includes(campo))
    .flatMap(([, mensajes]) => mensajes)
  if (sueltos.length > 0) return [...new Set(sueltos)].join(' ')
  return Object.keys(error.fieldErrors).length === 0 ? error.message : undefined
}
