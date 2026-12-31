import { FormMessage } from '@/shared/ui/FormMessage'

interface SacarFotoProps {
  foto: File | null
  onChange: (foto: File | null) => void
  /** Cómo se llama el botón cuando todavía no hay foto. */
  label?: string
}

/** El botón de la cámara del celular: una foto, opcional. */
export function SacarFoto({ foto, onChange, label = 'Agregar una foto' }: SacarFotoProps) {
  const texto = foto === null ? label : 'Cambiar la foto'
  return (
    <>
      <label className="button ordenes-foto">
        {texto}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          aria-label={texto}
          onChange={(event) => {
            onChange(event.target.files?.[0] ?? null)
          }}
        />
      </label>
      <FormMessage
        tone="info"
        message={foto === null ? undefined : `Va con la foto ${foto.name}.`}
      />
    </>
  )
}
