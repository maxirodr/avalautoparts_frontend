import { useState } from 'react'
import { Link } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { cuando } from '@/shared/format/cuando'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { BajaPorDefinir } from '../api/bandejaApi'
import { circuitoSchema } from '../api/comunes'
import { elegirTipoDeBaja } from '../api/tramitesApi'
import { nombreDelVehiculo, rpDe } from '../components/textosDelTramite'
import { ElegirCircuitoDialog } from '../ficha/ElegirCircuitoDialog'
import { useCambiarTramite, usePorDefinir } from '../hooks/useTramites'
import { RUTA_TRAMITES } from '../rutasDeTramites'

/** Los 08 que vuelven a la baja (§6.11): supervisión lo decidió y acá se elige con qué trámite. */
export function PorDefinirPage() {
  const bajas = usePorDefinir()
  const gestiona = useCan('tramites.gestionar')
  const [eligiendo, setEligiendo] = useState<BajaPorDefinir | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const elegir = useCambiarTramite((datos: { caso: string; circuito: string }) =>
    elegirTipoDeBaja(datos.caso, circuitoSchema.parse(datos.circuito)),
  )
  if (bajas.isPending) return <LoadingState label="Cargando las bajas…" />
  if (bajas.isError) {
    return <QueryProblem error={bajas.error} onRetry={() => void bajas.refetch()} />
  }

  const columnas: readonly Column<BajaPorDefinir>[] = [
    { header: 'RP', cell: ({ rp }) => rpDe(rp) },
    {
      header: 'Vehículo',
      cell: (baja) => (
        <>
          {nombreDelVehiculo(baja)}
          <span className="data-table__muted">{baja.dominio}</span>
        </>
      ),
    },
    { header: 'Desde', cell: ({ desde }) => cuando(desde) },
    {
      header: 'Tipo de baja',
      cell: (baja) =>
        gestiona ? (
          <Button
            aria-label={`Elegir el tipo de baja de ${rpDe(baja.rp)}`}
            onClick={() => {
              setMensaje(null)
              elegir.reset()
              setEligiendo(baja)
            }}
          >
            Elegir
          </Button>
        ) : (
          'Lo elige administración'
        ),
    },
  ]

  return (
    <Screen
      title="Tipo de baja por definir"
      lead="Vehículos que vuelven a la baja: hasta que se elige el trámite no se pueden desarmar"
      actions={
        <Link className="button-link" to={RUTA_TRAMITES}>
          Volver a la bandeja
        </Link>
      }
    >
      <FormMessage tone="success" message={mensaje} />
      {bajas.data.length === 0 ? (
        <EmptyState title="No hay bajas por definir" />
      ) : (
        <DataTable
          label="Bajas por definir"
          columns={columnas}
          rows={bajas.data}
          rowKey={({ caso_uuid }) => caso_uuid}
        />
      )}
      {eligiendo === null ? null : (
        <ElegirCircuitoDialog
          title={`Tipo de baja de ${rpDe(eligiendo.rp)}`}
          inicial=""
          pending={elegir.isPending}
          error={elegir.error?.message}
          onClose={() => {
            setEligiendo(null)
          }}
          onElegir={(circuito) => {
            elegir.mutate(
              { caso: eligiendo.caso_uuid, circuito },
              {
                onSuccess: ({ message }) => {
                  setEligiendo(null)
                  setMensaje(message)
                },
              },
            )
          }}
        />
      )}
    </Screen>
  )
}
