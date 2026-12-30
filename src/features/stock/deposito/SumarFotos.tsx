import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { FormMessage } from '@/shared/ui/FormMessage'
import { subirFotoDePieza } from '../confirmacion/sugeridasApi'

const TOPE = 3

/** Hasta tres fotos de la pieza sola; cada una sale en el momento, sin esperar al resto. */
export function SumarFotos({ pieza, yaTiene }: { pieza: string; yaTiene: number }) {
  const [tiene, setTiene] = useState(yaTiene)
  const subir = useMutation({
    mutationFn: (archivo: File) => subirFotoDePieza(pieza, archivo),
    onSuccess: () => {
      setTiene((antes) => antes + 1)
    },
  })
  return (
    <div className="fotos-de-deposito">
      <span>{`Fotos: ${String(tiene)} de ${String(TOPE)}`}</span>
      {tiene < TOPE ? (
        <label className="button foto-de-deposito">
          {subir.isPending ? 'Enviando la foto…' : 'Sacar una foto'}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            disabled={subir.isPending}
            onChange={(event) => {
              const archivo = event.target.files?.[0]
              event.target.value = ''
              if (archivo !== undefined) subir.mutate(archivo)
            }}
          />
        </label>
      ) : null}
      <FormMessage tone="success" message={subir.isSuccess ? 'Foto guardada.' : undefined} />
      <FormMessage message={subir.error?.message} />
    </div>
  )
}
