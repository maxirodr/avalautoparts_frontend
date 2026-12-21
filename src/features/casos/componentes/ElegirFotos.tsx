import { useId } from 'react'

/** Sin `image/*` solo: algunos equipos no ofrecen las HEIC del iPhone si no se nombran. */
const FORMATOS = 'image/*,.heic,.heif'

interface ElegirFotosProps {
  label: string
  disabled?: boolean
  onElegir: (fotos: File[]) => void
}

/** Botón para elegir o sacar una o varias fotos. */
export function ElegirFotos({ label, disabled = false, onElegir }: ElegirFotosProps) {
  const id = useId()
  return (
    <div className="casos-elegir">
      <input
        id={id}
        className="casos-elegir__input"
        type="file"
        accept={FORMATOS}
        multiple
        disabled={disabled}
        onChange={(event) => {
          onElegir([...(event.target.files ?? [])])
          event.target.value = ''
        }}
      />
      <label htmlFor={id} className="button-link">
        {label}
      </label>
    </div>
  )
}
