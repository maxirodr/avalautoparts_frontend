import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import type { ValidationError } from '@/shared/api/apiErrors'

/**
 * Pasa los errores de un 422 al formulario. Solo mapea los campos que el formulario declara;
 * lo que no corresponde a ningún campo (o el mensaje general) va a `root.server`.
 */
export function applyValidationErrors<TFieldValues extends FieldValues>(
  error: ValidationError,
  setError: UseFormSetError<TFieldValues>,
  fields: readonly Path<TFieldValues>[],
): void {
  const known = new Set<string>(fields)
  const unmatched: string[] = []

  for (const field of fields) {
    const [firstMessage] = error.fieldErrors[field] ?? []
    if (firstMessage !== undefined) setError(field, { type: 'server', message: firstMessage })
  }
  for (const [field, messages] of Object.entries(error.fieldErrors)) {
    if (!known.has(field)) unmatched.push(...messages)
  }

  if (unmatched.length > 0 || Object.keys(error.fieldErrors).length === 0) {
    const message = unmatched.length > 0 ? unmatched.join(' ') : error.message
    setError('root.server', { type: 'server', message })
  }
}
