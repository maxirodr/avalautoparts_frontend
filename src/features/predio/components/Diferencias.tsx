import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { Vehiculo } from '../api/predioApi'
import type { MarcasDePiezas } from '../recepcion/cargaDeRecepcion'
import { usePiezasEsperadas } from '../recepcion/useVehiculos'
import { FotosDelCaso } from './FotosDelCaso'
import { MarcarPiezas } from './MarcarPiezas'
import './piezas.css'

interface DiferenciasProps {
  vehiculo: Vehiculo
  /** Quien solo mira el predio ve las piezas que trae, sin marcar nada. */
  soloMirar?: boolean
  marcas: MarcasDePiezas
  onCambiar: (marcas: MarcasDePiezas) => void
}

/** Las piezas se dan por presentes; se marca solo lo que falta o está roto (§6.2). */
export function Diferencias({ vehiculo, marcas, onCambiar, soloMirar = false }: DiferenciasProps) {
  const [marcando, setMarcando] = useState(false)
  const piezas = usePiezasEsperadas(vehiculo.uuid)

  if (piezas.isPending) return <LoadingState />
  if (piezas.isError) {
    return <QueryProblem error={piezas.error} onRetry={() => void piezas.refetch()} />
  }
  const total = piezas.data.length
  if (total === 0) {
    return (
      <p className="recepcion__bloque">
        {vehiculo.tipo_caso === 'formulario_08'
          ? 'Se vende entero: se recibe sin cargar piezas.'
          : 'Este vehículo no tiene piezas para cargar.'}
      </p>
    )
  }

  if (soloMirar) {
    return (
      <section className="recepcion__bloque" aria-label="Piezas del vehículo">
        <p>{total === 1 ? 'El vehículo trae 1 pieza' : `El vehículo trae sus ${total} piezas`}</p>
        <FotosDelCaso fotos={vehiculo.fotos} />
        <ul className="marcadas">
          {piezas.data.map(({ uuid, descripcion }) => (
            <li key={uuid}>{descripcion}</li>
          ))}
        </ul>
      </section>
    )
  }

  const marcadas = Object.entries(marcas).filter(([, { estado }]) => estado !== 'esta')
  const vistas = Object.keys(marcas).length - marcadas.length

  return (
    <section className="recepcion__bloque" aria-label="Piezas del vehículo">
      <p>{total === 1 ? 'El vehículo trae 1 pieza' : `El vehículo trae sus ${total} piezas`}</p>
      <h2>Marcá solo lo que falta o está roto</h2>
      <FotosDelCaso fotos={vehiculo.fotos} />
      <ul className="marcadas">
        {marcadas.map(([uuid, { descripcion, estado, quedan }]) => (
          <li key={uuid}>
            <span>{descripcion}</span>
            <Chip tone="danger">
              {estado === 'falta' ? 'Falta' : 'Roto'}
              {quedan > 0 ? ` · quedan ${quedan}` : ''}
            </Chip>
          </li>
        ))}
      </ul>
      <p>
        {marcadas.length === 0 ? 'Todas' : `Las otras ${total - marcadas.length}`} quedan cargadas
        en el stock.{vistas > 0 ? ` Marcaste ${vistas} como vistas y bien.` : ''} Lo que no se llegó
        a ver queda a confirmar en el vehículo.
      </p>
      <Button
        className="button--large button--block"
        onClick={() => {
          setMarcando(true)
        }}
      >
        {marcadas.length === 0 ? 'Marcar una pieza' : 'Marcar otra pieza'}
      </Button>
      {marcando ? (
        <MarcarPiezas
          piezas={piezas.data}
          marcas={marcas}
          onCambiar={onCambiar}
          onClose={() => {
            setMarcando(false)
          }}
        />
      ) : null}
    </section>
  )
}
