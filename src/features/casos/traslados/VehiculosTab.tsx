import { useState } from 'react'
import { cuando } from '@/shared/format/cuando'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { TextField } from '@/shared/ui/TextField'
import { useDebounced } from '@/shared/ui/useDebounced'
import type { Posicion, VehiculoParado } from '../api/trasladosApi'
import { vehiculoEnUnRenglon } from '../componentes/nombreDelVehiculo'
import { ArmarBateaDialog } from './ArmarBateaDialog'
import { EmitirTrasladoDialog } from './EmitirTrasladoDialog'
import { LugarField } from './LugarField'
import { useEmiteTraslados } from './permisosDeTraslados'
import { LugaresLibres } from './LugaresLibres'
import { useNombreDelLugar, useVehiculosEnLogistica } from './useTraslados'

/** Dónde está cada vehículo; de acá sale el traslado de uno, o la batea con varios. */
export function VehiculosTab() {
  const emite = useEmiteTraslados()
  const [filtros, setFiltros] = useState({ ubicacion: '', page: 1 })
  const [texto, setTexto] = useState('')
  const [elegidos, setElegidos] = useState<readonly VehiculoParado[]>([])
  const [abierto, setAbierto] = useState<VehiculoParado | 'batea' | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const vehiculos = useVehiculosEnLogistica({ ...filtros, buscar: useDebounced(texto.trim()) })

  if (vehiculos.isPending) return <LoadingState label="Cargando los vehículos…" />
  if (vehiculos.isError) {
    return <QueryProblem error={vehiculos.error} onRetry={() => void vehiculos.refetch()} />
  }
  const { items, lastPage } = vehiculos.data
  const cerrar = () => {
    setAbierto(null)
  }
  const terminar = (mensaje: string) => {
    setAbierto(null)
    setElegidos([])
    setAviso(mensaje)
  }
  const elegir = (vehiculo: VehiculoParado, va: boolean) => {
    const otros = elegidos.filter(({ uuid }) => uuid !== vehiculo.uuid)
    setElegidos(va ? [...otros, vehiculo] : otros)
  }
  const conAcciones: readonly Column<VehiculoParado>[] = [
    {
      header: 'Va en la batea',
      cell: (vehiculo) => (
        <label className="checkbox-field">
          <input
            type="checkbox"
            aria-label={`Elegir ${vehiculoEnUnRenglon(vehiculo)}`}
            checked={elegidos.some(({ uuid }) => uuid === vehiculo.uuid)}
            onChange={(event) => {
              elegir(vehiculo, event.target.checked)
            }}
          />
        </label>
      ),
    },
    {
      header: 'Traslado',
      cell: (vehiculo) => (
        <Button
          aria-label={`Trasladar ${vehiculoEnUnRenglon(vehiculo)}`}
          onClick={() => {
            setAviso(null)
            setAbierto(vehiculo)
          }}
        >
          Trasladar
        </Button>
      ),
    },
  ]

  return (
    <>
      <FormMessage tone="success" message={aviso} />
      <LugaresLibres />
      <div className="screen__filters">
        <TextField
          label="Buscar por RP, dominio, número de siniestro o compañía"
          type="search"
          value={texto}
          onChange={(event) => {
            setTexto(event.target.value)
            setFiltros({ ...filtros, page: 1 })
          }}
        />
        <LugarField
          label="Parados en"
          placeholder="Todos los lugares"
          value={filtros.ubicacion}
          onChange={(event) => {
            setFiltros({ ubicacion: event.target.value, page: 1 })
          }}
        />
      </div>
      {elegidos.length === 0 ? null : (
        <div className="screen__actions">
          <Button
            className="button--primary"
            onClick={() => {
              setAviso(null)
              setAbierto('batea')
            }}
          >
            Armar una batea con{' '}
            {elegidos.length === 1 ? '1 vehículo' : `${elegidos.length} vehículos`}
          </Button>
        </div>
      )}
      {items.length === 0 ? (
        <EmptyState title="No hay vehículos con esos filtros" />
      ) : (
        <DataTable
          label="Dónde está cada vehículo"
          columns={emite ? [...COLUMNAS, ...conAcciones] : COLUMNAS}
          rows={items}
          rowKey={({ uuid }) => uuid}
        />
      )}
      <Pagination
        page={filtros.page}
        lastPage={lastPage}
        onChange={(page) => {
          setFiltros({ ...filtros, page })
        }}
      />
      {abierto === 'batea' ? (
        <ArmarBateaDialog vehiculos={elegidos} onClose={cerrar} onDone={terminar} />
      ) : null}
      {abierto === null || abierto === 'batea' ? null : (
        <EmitirTrasladoDialog
          caso={abierto.uuid}
          posicion={abierto.posicion}
          onClose={cerrar}
          onDone={terminar}
        />
      )}
    </>
  )
}

const COLUMNAS: readonly Column<VehiculoParado>[] = [
  { header: 'RP', cell: ({ rp }) => <span className="casos-rp">{rp ?? 'Sin RP'}</span> },
  {
    header: 'Vehículo',
    cell: (vehiculo) => (
      <>
        {vehiculoEnUnRenglon(vehiculo)}
        {vehiculo.complicado ? <Chip tone="danger">Caso complicado</Chip> : null}
      </>
    ),
  },
  { header: 'Dónde está', cell: ({ posicion }) => <Donde posicion={posicion} /> },
  {
    header: '¿Se puede desarmar?',
    cell: ({ apto, motivo_no_apto }) =>
      apto ? (
        <Chip tone="success">Apto</Chip>
      ) : (
        <>
          <Chip tone="danger">No apto</Chip> {motivo_no_apto}
        </>
      ),
  },
  {
    header: 'Desde',
    cell: ({ posicion }) =>
      posicion === null || posicion.desde === null ? '—' : cuando(posicion.desde),
  },
]

function Donde({ posicion }: { posicion: Posicion | null }) {
  const nombre = useNombreDelLugar()
  if (posicion === null) return 'Sin traslados'
  return posicion.en_viaje ? (
    <Chip tone="info">Viajando a {nombre(posicion.destino)}</Chip>
  ) : (
    nombre(posicion.ubicacion)
  )
}
