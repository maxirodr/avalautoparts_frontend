import { useState } from 'react'
import { columnasDeLogistica } from '@/features/ordenes/logistica/columnasDeLogistica'
import { useDecideSobreVehiculos } from '@/features/ordenes/logistica/useDecideSobreVehiculos'
import { MasDesarmadosResumen } from '@/features/ordenes/logistica/MasDesarmadosResumen'
import { NoSePudoCargar } from '@/features/ordenes/logistica/NoSePudoCargar'
import { useLogisticaDeOrdenes } from '@/features/ordenes/logistica/useLogisticaDeOrdenes'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { TextField } from '@/shared/ui/TextField'
import { useDebounced } from '@/shared/ui/useDebounced'
import type { VehiculoParado } from '../api/trasladosApi'
import { vehiculoEnUnRenglon } from '../componentes/nombreDelVehiculo'
import { COLUMNAS_DE_VEHICULOS } from './columnasDeVehiculos'
import { ArmarBateaDialog } from './ArmarBateaDialog'
import { EmitirTrasladoDialog } from './EmitirTrasladoDialog'
import { LugarField } from './LugarField'
import { useEmiteTraslados } from './permisosDeTraslados'
import { LugaresLibres } from './LugaresLibres'
import { useVehiculosEnLogistica } from './useTraslados'

/** Dónde está cada vehículo; de acá sale el traslado de uno, o la batea con varios. */
export function VehiculosTab() {
  const emite = useEmiteTraslados()
  const [filtros, setFiltros] = useState({ ubicacion: '', page: 1 })
  const [texto, setTexto] = useState('')
  const [elegidos, setElegidos] = useState<readonly VehiculoParado[]>([])
  const [abierto, setAbierto] = useState<VehiculoParado | 'batea' | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const vehiculos = useVehiculosEnLogistica({ ...filtros, buscar: useDebounced(texto.trim()) })
  // Lo que suman las órdenes es secundario: si no carga, los vehículos se siguen viendo.
  const deOrdenes = useLogisticaDeOrdenes(vehiculos.data?.items.map(({ uuid }) => uuid) ?? [])
  const decide = useDecideSobreVehiculos()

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
      <MasDesarmadosResumen />
      <NoSePudoCargar
        que="cuánto le queda por desarmar a cada vehículo ni sus pedidos a las grúas"
        error={deOrdenes.error}
        onReintentar={deOrdenes.reintentar}
      />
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
          columns={[
            ...COLUMNAS_DE_VEHICULOS,
            ...columnasDeLogistica<VehiculoParado>({
              logistica: deOrdenes,
              decide,
              onAviso: setAviso,
            }),
            ...(emite ? conAcciones : []),
          ]}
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
