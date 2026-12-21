import { ConfirmationRequiredError } from '@/shared/api/apiErrors'

/** El mensaje para mostrar en la pantalla: una pregunta del servidor no es un error. */
export const mensajeDeError = (error: Error | null): string | undefined =>
  error === null || error instanceof ConfirmationRequiredError ? undefined : error.message
