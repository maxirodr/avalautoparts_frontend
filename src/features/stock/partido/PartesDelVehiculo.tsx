import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import type { Estructura } from './partidoApi'
import { NOMBRE_DE_LA_PARTE } from './textos'

const ESTADO: Record<Estructura['estado'], string | null> = {
  guardada: null,
  compactada: 'Compactada',
  vendida_como_corte: 'Vendida como corte',
}

interface PartesDelVehiculoProps {
  partes: readonly Estructura[]
  /** Sin él, las partes solo se miran. */
  onUbicar?: ((parte: Estructura) => void) | undefined
}

const cuantas = (n: number) => (n === 1 ? '1 pieza puesta' : `${String(n)} piezas puestas`)

/** Las partes del vehículo partido, cada una con su lugar y lo que todavía tiene puesto. */
export function PartesDelVehiculo({ partes, onUbicar }: PartesDelVehiculoProps) {
  return (
    <ul className="partido__partes" aria-label="Partes del vehículo">
      {partes.map((parte) => {
        const nombre = NOMBRE_DE_LA_PARTE[parte.tipo]
        const estado = ESTADO[parte.estado]
        return (
          <li key={parte.uuid} className="partido__parte" aria-label={nombre}>
            <strong>{nombre}</strong>
            {estado === null ? null : <Chip tone="muted">{estado}</Chip>}
            <span>{parte.ubicacion}</span>
            <span className="partido__nota">{cuantas(parte.piezas_puestas)}</span>
            {onUbicar !== undefined && parte.estado === 'guardada' ? (
              <Button
                aria-label={`Ubicar ${nombre.toLowerCase()}`}
                onClick={() => {
                  onUbicar(parte)
                }}
              >
                Ubicar
              </Button>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
