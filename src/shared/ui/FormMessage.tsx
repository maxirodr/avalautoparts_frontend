import './field.css'

interface FormMessageProps {
  message: string | null | undefined
  tone?: 'error' | 'success' | 'info'
}

/** Mensaje general de un formulario (el del servidor tal cual). Se anuncia al lector de pantalla. */
export function FormMessage({ message, tone = 'error' }: FormMessageProps) {
  if (message === null || message === undefined || message === '') return null
  return (
    <p
      className={`form-message form-message--${tone}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {message}
    </p>
  )
}
