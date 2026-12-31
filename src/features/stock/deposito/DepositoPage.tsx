import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { Screen } from '@/shared/ui/Screen'
import { SelectField } from '@/shared/ui/SelectField'
import { Tabs, type Tab } from '@/shared/ui/Tabs'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { Partidos } from '../partido/Partidos'
import { AltaDePiezaDialog } from './AltaDePiezaDialog'
import { LoteDelVehiculo } from './LoteDelVehiculo'
import { PorUbicar } from './PorUbicar'
import { Sueltas } from './Sueltas'
import { useDepositoDeTrabajo } from './useDepositoDeTrabajo'
import './deposito.css'

type Parte = 'sueltas' | 'lote' | 'por-ubicar' | 'partidos'

const PARTES: readonly Tab<Parte>[] = [
  { value: 'sueltas', label: 'Sueltas' },
  { value: 'lote', label: 'Lote de un vehículo' },
  { value: 'por-ubicar', label: 'Por ubicar' },
  { value: 'partidos', label: 'Vehículos partidos' },
]
const SOLO_PEGADO: readonly Tab<Parte>[] = PARTES.filter(({ value }) => value === 'por-ubicar')

/**
 * El depósito (C.4), desde el celular: recibir lo que baja del predio, pegarle la oblea y ubicarlo, y dar de alta
 * la pieza que no vino por ese camino, con o sin documentación.
 */
export function DepositoPage() {
  const ubica = useCan('stock.deposito')
  const pega = useCan('stock.pegar_oblea')
  const soloPega = pega && !ubica
  const [parte, setParte] = useState<Parte>(soloPega ? 'por-ubicar' : 'sueltas')
  const trabajo = useDepositoDeTrabajo()
  const { deposito } = trabajo
  const [alta, setAlta] = useState(false)

  return (
    <Screen
      title="Depósito"
      lead={deposito === null ? 'Recibir, etiquetar y ubicar.' : `Trabajás en ${deposito.nombre}.`}
      actions={
        ubica && deposito !== null ? (
          <Button
            onClick={() => {
              setAlta(true)
            }}
          >
            Dar de alta una pieza
          </Button>
        ) : undefined
      }
    >
      {alta && deposito !== null ? (
        <AltaDePiezaDialog
          deposito={deposito}
          onClose={() => {
            setAlta(false)
          }}
        />
      ) : null}
      {trabajo.isPending ? <LoadingState /> : null}
      {trabajo.error === null ? null : (
        <QueryProblem error={trabajo.error} onRetry={trabajo.refetch} />
      )}
      {!trabajo.isPending && trabajo.error === null && trabajo.depositos.length === 0 ? (
        <EmptyState
          title="Ninguna ubicación guarda autopartes"
          description="Se marca en Zonas y sectores, al editar la ubicación."
        />
      ) : null}
      {trabajo.hayQueElegir ? (
        <SelectField
          label="Depósito"
          placeholder="Elegí el depósito"
          options={trabajo.depositos.map(({ uuid, nombre }) => ({ value: uuid, label: nombre }))}
          value={deposito?.uuid ?? ''}
          onChange={(event) => {
            trabajo.elegir(event.target.value)
          }}
        />
      ) : null}
      {deposito === null ? null : (
        <Tabs
          label="Partes del depósito"
          tabs={soloPega ? SOLO_PEGADO : PARTES}
          value={parte}
          onChange={setParte}
        >
          {parte === 'sueltas' ? <Sueltas deposito={deposito.uuid} puedeRecibir={ubica} /> : null}
          {parte === 'lote' ? (
            <LoteDelVehiculo deposito={deposito.uuid} puedeRecibir={ubica} />
          ) : null}
          {parte === 'por-ubicar' ? (
            <PorUbicar key={deposito.uuid} deposito={deposito} ubica={ubica} pega={pega} />
          ) : null}
          {parte === 'partidos' ? <Partidos /> : null}
        </Tabs>
      )}
    </Screen>
  )
}
