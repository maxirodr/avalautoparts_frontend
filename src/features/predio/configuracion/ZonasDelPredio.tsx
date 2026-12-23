import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { fetchZonas, type Sector, type Zona } from '../api/configuracionApi'
import { nombreDelSector } from './nombreDelSector'
import { SectorDialog } from './SectorDialog'
import { ZonaDialog } from './ZonaDialog'

type Edicion =
  | { que: 'zona'; zona: Zona | null }
  | { que: 'sector'; zona: Zona; sector: Sector | null; provisorio: boolean }

export function ZonasDelPredio({
  ubicacion,
  puedeEditar,
}: {
  ubicacion: string
  puedeEditar: boolean
}) {
  const [edicion, setEdicion] = useState<Edicion | null>(null)
  const zonas = useQuery({
    queryKey: ['predio', 'zonas', ubicacion],
    queryFn: async () => (await fetchZonas(ubicacion)).data,
  })
  const cerrar = () => {
    setEdicion(null)
  }

  if (zonas.isPending) return <LoadingState />
  if (zonas.isError) {
    return <QueryProblem error={zonas.error} onRetry={() => void zonas.refetch()} />
  }
  return (
    <>
      {zonas.data.length === 0 ? (
        <EmptyState
          title="Todavía no tiene zonas"
          description="Si acá se estacionan vehículos, cargá sus zonas y sectores."
        />
      ) : null}
      {zonas.data.map((zona) => (
        <ZonaConSectores key={zona.uuid} zona={zona} onEditar={puedeEditar ? setEdicion : null} />
      ))}
      {puedeEditar ? (
        <div>
          <Button
            onClick={() => {
              setEdicion({ que: 'zona', zona: null })
            }}
          >
            Agregar zona
          </Button>
        </div>
      ) : null}
      {edicion?.que === 'zona' ? (
        <ZonaDialog ubicacion={ubicacion} zona={edicion.zona} onClose={cerrar} />
      ) : null}
      {edicion?.que === 'sector' ? <SectorDialog {...edicion} onClose={cerrar} /> : null}
    </>
  )
}

interface ZonaConSectoresProps {
  zona: Zona
  /** null: quien solo mira ve los topes, sin poder cambiarlos. */
  onEditar: ((edicion: Edicion) => void) | null
}

function ZonaConSectores({ zona, onEditar }: ZonaConSectoresProps) {
  const titulo = zona.nombre === null ? `Zona ${zona.letra}` : `Zona ${zona.letra} · ${zona.nombre}`
  return (
    <section className="configuracion__zona" aria-label={titulo}>
      <header>
        <h2>{titulo}</h2>
        <span>{`Tope: ${String(zona.tope)}${zona.activo ? '' : ' · sin uso'}`}</span>
        {onEditar === null ? null : (
          <Button
            aria-label={`Editar la zona ${zona.letra}`}
            onClick={() => {
              onEditar({ que: 'zona', zona })
            }}
          >
            Editar
          </Button>
        )}
      </header>
      <ul>
        {zona.sectores.map((sector) => (
          <li key={sector.uuid}>
            {onEditar === null ? (
              <span className="configuracion__sector">
                <strong>{nombreDelSector(zona, sector)}</strong>
                <span>{topeDelSector(sector)}</span>
              </span>
            ) : (
              <button
                type="button"
                className="configuracion__sector"
                onClick={() => {
                  onEditar({ que: 'sector', zona, sector, provisorio: sector.es_provisorio })
                }}
              >
                <strong>{nombreDelSector(zona, sector)}</strong>
                <span>{topeDelSector(sector)}</span>
              </button>
            )}
          </li>
        ))}
      </ul>
      {onEditar === null ? null : (
        <div className="configuracion__acciones">
          <Button
            onClick={() => {
              onEditar({ que: 'sector', zona, sector: null, provisorio: false })
            }}
          >
            Agregar sector
          </Button>
          <Button
            onClick={() => {
              onEditar({ que: 'sector', zona, sector: null, provisorio: true })
            }}
          >
            Agregar ubicación provisoria
          </Button>
        </div>
      )}
    </section>
  )
}

function topeDelSector({ activo, tope }: Sector): string {
  if (!activo) return 'Sin uso'
  return tope === null ? 'Sin tope' : `Tope: ${String(tope)}`
}
