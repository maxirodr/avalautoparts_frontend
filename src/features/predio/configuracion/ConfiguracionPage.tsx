import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { Screen } from '@/shared/ui/Screen'
import { SelectField } from '@/shared/ui/SelectField'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { fetchUbicaciones, FUNCIONES, type Ubicacion } from '../api/configuracionApi'
import { UbicacionDialog } from './UbicacionDialog'
import { ZonasDelPredio } from './ZonasDelPredio'
import './configuracion.css'

/** Las ubicaciones con sus zonas, sectores y topes, que edita quien organiza el predio (§6.2). */
export function ConfiguracionPage() {
  // Quien solo mira la configuración la ve entera, sin los botones que la cambian.
  const puedeEditar = useCan('predio.configurar')
  const [params, setParams] = useSearchParams()
  const [editando, setEditando] = useState<{ ubicacion: Ubicacion | null } | null>(null)
  const ubicaciones = useQuery({
    queryKey: ['predio', 'ubicaciones'],
    queryFn: async () => (await fetchUbicaciones()).data,
  })
  const elegida =
    ubicaciones.data?.find(({ uuid }) => uuid === params.get('ubicacion')) ?? ubicaciones.data?.[0]

  return (
    <Screen
      title="Zonas y sectores"
      lead="Cuántos vehículos entran en cada lugar."
      actions={
        !puedeEditar ? undefined : (
          <Button
            onClick={() => {
              setEditando({ ubicacion: null })
            }}
          >
            Nueva ubicación
          </Button>
        )
      }
      foot="Bajar un tope no mueve los vehículos que ya están: solo deja de ofrecer ese lugar hasta que se libere. Lo que se deja de usar conserva su historia."
    >
      {ubicaciones.isPending ? <LoadingState /> : null}
      {ubicaciones.isError ? (
        <QueryProblem error={ubicaciones.error} onRetry={() => void ubicaciones.refetch()} />
      ) : null}
      {ubicaciones.data?.length === 0 ? (
        <EmptyState
          title="Todavía no hay ubicaciones"
          description="Cargá la primera para armar sus zonas y sectores."
        />
      ) : null}
      {elegida === undefined ? null : (
        <>
          <div className="configuracion__ubicacion">
            <SelectField
              label="Ubicación"
              options={(ubicaciones.data ?? []).map(({ uuid, nombre }) => ({
                value: uuid,
                label: nombre,
              }))}
              value={elegida.uuid}
              onChange={(event) => {
                setParams({ ubicacion: event.target.value })
              }}
            />
            {puedeEditar ? (
              <Button
                onClick={() => {
                  setEditando({ ubicacion: elegida })
                }}
              >
                Editar la ubicación
              </Button>
            ) : null}
          </div>
          <DatosDeLaUbicacion ubicacion={elegida} />
          <ZonasDelPredio key={elegida.uuid} ubicacion={elegida.uuid} puedeEditar={puedeEditar} />
        </>
      )}
      {editando === null ? null : (
        <UbicacionDialog
          ubicacion={editando.ubicacion}
          onClose={() => {
            setEditando(null)
          }}
        />
      )}
    </Screen>
  )
}

function DatosDeLaUbicacion({ ubicacion }: { ubicacion: Ubicacion }) {
  const { tipo, direccion, activo, funciones } = ubicacion
  return (
    <div className="chips">
      {activo ? null : <Chip tone="muted">Sin uso</Chip>}
      {tipo === 'deposito_tercero' ? <Chip tone="muted">Depósito de terceros</Chip> : null}
      {FUNCIONES.filter(({ value }) => funciones.includes(value)).map(({ value, label }) => (
        <Chip key={value}>{label}</Chip>
      ))}
      {direccion === null ? null : <span>{direccion}</span>}
    </div>
  )
}
