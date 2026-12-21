import { useMutation } from '@tanstack/react-query'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import type { Conservacion } from '../api/stockApi'
import { subirFotoDePieza, type PiezaSugerida, type Revision } from './sugeridasApi'

const ESTADOS: readonly { valor: Conservacion; texto: string }[] = [
  { valor: 'muy_bueno', texto: 'Muy bueno' },
  { valor: 'bueno', texto: 'Bueno' },
  { valor: 'regular', texto: 'Regular' },
  { valor: 'malo', texto: 'Malo' },
]

interface PiezaARevisarProps {
  pieza: PiezaSugerida
  revision: Revision | undefined
  onRevisar: (revision: Revision | null) => void
}

/** Está o no está, a un toque; el estado y la foto son opcionales. Tocar de nuevo lo desmarca. */
export function PiezaARevisar({ pieza, revision, onRevisar }: PiezaARevisarProps) {
  const esta = revision?.resultado === 'confirmada'
  const noEsta = revision?.resultado === 'descartada'
  return (
    <li aria-label={pieza.nombre}>
      <strong>{pieza.nombre}</strong>
      <div className="revisar__botones">
        <Button
          className="revisar__boton revisar__boton--esta"
          aria-pressed={esta}
          onClick={() => {
            onRevisar(esta ? null : { resultado: 'confirmada', estado_conservacion: null })
          }}
        >
          Está
        </Button>
        <Button
          className="revisar__boton revisar__boton--no-esta"
          aria-pressed={noEsta}
          onClick={() => {
            onRevisar(noEsta ? null : { resultado: 'descartada' })
          }}
        >
          No está
        </Button>
      </div>
      {esta ? (
        <>
          <div className="revisar__estados" role="group" aria-label="Estado (opcional)">
            {ESTADOS.map(({ valor, texto }) => {
              const elegido = revision.estado_conservacion === valor
              return (
                <Button
                  key={valor}
                  className="revisar__boton"
                  aria-pressed={elegido}
                  onClick={() => {
                    onRevisar({
                      resultado: 'confirmada',
                      estado_conservacion: elegido ? null : valor,
                    })
                  }}
                >
                  {texto}
                </Button>
              )
            })}
          </div>
          <FotoDeLaRevision pieza={pieza} />
        </>
      ) : null}
    </li>
  )
}

function FotoDeLaRevision({ pieza }: { pieza: PiezaSugerida }) {
  const subir = useMutation({
    mutationFn: (archivo: File) => subirFotoDePieza(pieza.uuid, archivo),
  })
  return (
    <>
      <label className="button revisar__foto">
        {subir.isPending ? 'Enviando la foto…' : subir.isSuccess ? 'Sacar otra foto' : 'Sacar foto'}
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
      <FormMessage tone="success" message={subir.isSuccess ? 'Foto guardada.' : undefined} />
      <FormMessage message={subir.error?.message} />
    </>
  )
}
