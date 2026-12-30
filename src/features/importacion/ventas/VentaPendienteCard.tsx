import { useId, useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import type { Candidata, VentaPendiente } from '../api/cambioApi'
import { useResolverVenta } from '../hooks/useCambio'

interface Props {
  venta: VentaPendiente
  onResuelta: (mensaje: string | null) => void
}

const nombreDeLaVenta = ({ pieza, rp, oblea }: VentaPendiente): string =>
  [pieza, rp === null ? null : `RP ${String(rp)}`, oblea === null ? null : `Oblea ${oblea}`]
    .filter((parte) => parte !== null)
    .join(' · ')

const nombreDeLaCandidata = ({ rp, estanteria, disponible }: Candidata, numero: number): string =>
  [
    `Pieza ${String(numero)}`,
    rp === null ? null : `RP ${String(rp)}`,
    estanteria === null ? 'sin estantería' : `estantería ${estanteria}`,
    disponible ? null : 'ya no está disponible',
  ]
    .filter((parte) => parte !== null)
    .join(' · ')

/** Una venta del sistema viejo que no se descontó sola: se elige la pieza o se descarta. */
export function VentaPendienteCard({ venta, onResuelta }: Props) {
  const tituloId = useId()
  const [elegida, setElegida] = useState<string | null>(null)
  const [descartando, setDescartando] = useState(false)
  const resolver = useResolverVenta()
  const titulo = nombreDeLaVenta(venta)

  const mandar = (pieza: string | null) => {
    resolver.mutate(
      { venta: venta.uuid, pieza },
      {
        onSuccess: ({ message }) => {
          setDescartando(false)
          onResuelta(message)
        },
      },
    )
  }

  return (
    <li className="importacion-venta" aria-labelledby={tituloId}>
      <h3 id={tituloId}>{titulo}</h3>
      {venta.motivo_texto === null ? null : <p>{venta.motivo_texto}</p>}
      {venta.candidatas.length === 0 ? null : (
        <fieldset className="checkbox-group">
          <legend className="field__label">¿Cuál se vendió?</legend>
          {venta.candidatas.map((candidata, indice) => (
            <label key={candidata.uuid} className="checkbox-field">
              <input
                type="radio"
                name={`venta-${venta.uuid}`}
                value={candidata.uuid}
                disabled={!candidata.disponible}
                checked={elegida === candidata.uuid}
                onChange={() => {
                  setElegida(candidata.uuid)
                }}
              />
              {nombreDeLaCandidata(candidata, indice + 1)}
            </label>
          ))}
        </fieldset>
      )}
      <FormMessage message={descartando ? undefined : resolver.error?.message} />
      <div className="importacion-acciones">
        {venta.candidatas.length === 0 ? null : (
          <Button
            className="button--primary"
            disabled={elegida === null || resolver.isPending}
            onClick={() => {
              if (elegida !== null) mandar(elegida)
            }}
          >
            Descontar la elegida
          </Button>
        )}
        <Button
          disabled={resolver.isPending}
          onClick={() => {
            resolver.reset()
            setDescartando(true)
          }}
        >
          No es ninguna
        </Button>
      </div>
      {descartando ? (
        <ConfirmDialog
          title="Descartar la venta"
          description={`«${titulo}» no se descuenta de ninguna pieza y sale de la lista. No se vuelve atrás.`}
          confirmLabel="Sí, descartar"
          pending={resolver.isPending}
          error={resolver.error?.message}
          onConfirm={() => {
            mandar(null)
          }}
          onClose={() => {
            setDescartando(false)
          }}
        />
      ) : null}
    </li>
  )
}
