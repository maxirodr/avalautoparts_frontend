import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ValidationError } from '@/shared/api/apiErrors'
import { applyValidationErrors } from '@/shared/forms/applyValidationErrors'

/**
 * Lleva el error del servidor al formulario: los 422 por campo a su campo; la regla de negocio,
 * el 429 o la falta de señal, con su mensaje real, al mensaje general (`root.server`).
 */
export function showServerError<TFieldValues extends FieldValues>(
  error: Error,
  setError: UseFormSetError<TFieldValues>,
  fields: readonly Path<TFieldValues>[],
): void {
  if (error instanceof ValidationError) {
    applyValidationErrors(error, setError, fields)
    return
  }
  setError('root.server', { type: 'server', message: error.message })
}
