import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { encuadrarFoto, type Recorte } from '../api/fichaApi'
import { useCambiarParteDelCaso } from '../useCasos'
import { AJUSTE_INICIAL, recorteDe, type Tamanio } from './encuadre'

interface EncuadreDialogProps {
  caso: string
  foto: string
  original: string
  onClose: () => void
  onDone: (mensaje: string) => void
}

const CONTROLES = [
  ['tamanio', 'Cuánto entra', 20],
  ['horizontal', 'Izquierda o derecha', 0],
  ['vertical', 'Arriba o abajo', 0],
] as const

const parte = (valor: number, total: number) => `${(valor * 100) / total}%`

/** Vuelve a encuadrar la foto a 3×2: recortando un lado o entera sobre fondo blanco. */
export function EncuadreDialog({ caso, foto, original, onClose, onDone }: EncuadreDialogProps) {
  const [medidas, setMedidas] = useState<Tamanio | null>(null)
  const [noSeVe, setNoSeVe] = useState(false)
  const [ajuste, setAjuste] = useState(AJUSTE_INICIAL)
  const encuadrar = useCambiarParteDelCaso(caso, (recorte: Recorte | null) =>
    encuadrarFoto(caso, foto, recorte),
  )
  const recorte = medidas === null ? null : recorteDe(medidas, ajuste)
  const guardar = (elegido: Recorte | null) => () => {
    encuadrar.mutate(elegido, {
      onSuccess: ({ message }) => {
        onDone(message ?? 'La foto quedó con el encuadre nuevo.')
      },
    })
  }

  return (
    <Dialog
      title="Encuadrar la foto"
      description="El ente pide las fotos en 3×2. Elegí qué parte queda, o dejala entera sobre fondo blanco."
      onClose={onClose}
    >
      {noSeVe ? (
        <FormMessage
          tone="info"
          message="Este navegador no puede mostrar la foto original. Se puede dejar entera sobre fondo blanco."
        />
      ) : (
        <div className="casos-encuadre">
          <img
            src={original}
            alt="La foto original"
            onLoad={({ currentTarget }) => {
              setMedidas({ ancho: currentTarget.naturalWidth, alto: currentTarget.naturalHeight })
            }}
            onError={() => {
              setNoSeVe(true)
            }}
          />
          {recorte === null || medidas === null ? null : (
            <span
              className="casos-encuadre__recuadro"
              style={{
                left: parte(recorte.x, medidas.ancho),
                top: parte(recorte.y, medidas.alto),
                width: parte(recorte.ancho, medidas.ancho),
                height: parte(recorte.alto, medidas.alto),
              }}
            />
          )}
        </div>
      )}
      {recorte === null
        ? null
        : CONTROLES.map(([cual, etiqueta, minimo]) => (
            <label key={cual} className="casos-encuadre__control">
              {etiqueta}
              <input
                type="range"
                min={minimo}
                max={100}
                value={ajuste[cual]}
                onChange={(event) => {
                  setAjuste({ ...ajuste, [cual]: event.target.valueAsNumber })
                }}
              />
            </label>
          ))}
      <FormMessage message={encuadrar.error?.message} />
      <div className="dialog__actions">
        <Button disabled={encuadrar.isPending} onClick={guardar(null)}>
          Dejarla entera
        </Button>
        <Button
          className="button--primary"
          disabled={encuadrar.isPending || recorte === null}
          onClick={guardar(recorte)}
        >
          Usar este recorte
        </Button>
      </div>
    </Dialog>
  )
}
