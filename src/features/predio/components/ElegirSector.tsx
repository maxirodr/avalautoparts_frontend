import { useState } from 'react'
import { usePerfil } from '@/features/identidad/session/PerfilContext'
import { cuando } from '@/shared/format/cuando'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { PredioLibre, SectorLibre } from '../api/predioApi'
import { useLugaresLibres } from '../hooks/useLugaresLibres'
import './sectores.css'

interface ElegirSectorProps {
  elegido: string | null
  /** Todavía no se eligió el vehículo: solo se ve cuántos lugares hay. */
  soloMirar?: boolean
  onElegir: (sector: { uuid: string; nombre: string }) => void
}

const lugaresDe = ({ lleno, libres }: SectorLibre): string => {
  if (lleno) return 'Completo'
  if (libres === null) return 'Sin tope'
  return libres === 1 ? '1 libre' : `${libres} libres`
}

/** Predio y sector, con los lugares libres de cada uno. El completo no se puede elegir. */
export function ElegirSector({ elegido, soloMirar = false, onElegir }: ElegirSectorProps) {
  const sucursal = usePerfil()?.sucursal?.nombre
  const [predioElegido, setPredioElegido] = useState<string | null>(null)
  const lugares = useLugaresLibres()
  const titulo = soloMirar ? 'Lugares libres' : '¿Dónde queda?'

  if (lugares.isPending) return <LoadingState />
  if (lugares.isError) {
    return <QueryProblem error={lugares.error} onRetry={() => void lugares.refetch()} />
  }
  const { datos: predios, guardadoAt } = lugares.data
  const predio = predioInicial(predios, predioElegido, elegido, sucursal)
  if (predio === undefined) {
    return <FormMessage message="Todavía no hay sectores cargados en los predios." />
  }

  return (
    <section className="recepcion__bloque" aria-label={titulo}>
      <h2>{titulo}</h2>
      {guardadoAt === null ? null : (
        <FormMessage
          tone="info"
          message={`Sin señal. Lugares libres con los datos de ${cuando(new Date(guardadoAt).toISOString())}.`}
        />
      )}
      {predios.length > 1 ? (
        <SelectField
          label="Predio"
          options={predios.map(({ uuid, nombre }) => ({ value: uuid, label: nombre }))}
          value={predio.uuid}
          onChange={(event) => {
            setPredioElegido(event.target.value)
          }}
        />
      ) : null}
      <ul className="sectores">
        {predio.sectores.map((sector) => (
          <li key={sector.uuid}>
            <button
              type="button"
              className={`sector${sector.lleno ? ' sector--completo' : ''}`}
              aria-pressed={sector.uuid === elegido}
              disabled={sector.lleno || soloMirar}
              onClick={() => {
                onElegir({ uuid: sector.uuid, nombre: `${predio.nombre} · ${sector.etiqueta}` })
              }}
            >
              <strong>{sector.etiqueta}</strong> <span>{lugaresDe(sector)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** El que eligió; si no, el del sector ya elegido; si no, el de la sucursal donde está trabajando. */
function predioInicial(
  predios: readonly PredioLibre[],
  predioElegido: string | null,
  sector: string | null,
  sucursal: string | undefined,
): PredioLibre | undefined {
  return (
    predios.find(({ uuid }) => uuid === predioElegido) ??
    predios.find(({ sectores }) => sectores.some(({ uuid }) => uuid === sector)) ??
    predios.find(({ nombre }) => nombre === sucursal) ??
    predios[0]
  )
}
