import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { fetchDepositos, type Deposito, type Estanteria } from './depositosApi'
import { EstanteriaDialog } from './EstanteriaDialog'
import './depositos.css'

const lugar = ({ activo, libres }: Estanteria): string => {
  if (!activo) return 'Sin uso'
  if (libres === null) return 'Sin tope'
  return libres === 0 ? 'Completa' : `${String(libres)} libres`
}

const COLUMNAS: readonly Column<Estanteria>[] = [
  { header: 'Nombre', cell: ({ nombre }) => nombre },
  {
    header: 'Es',
    cell: ({ tipo }) => (tipo === 'sector_deposito' ? 'Sector con nombre' : 'Estantería'),
  },
  { header: 'Piezas', cell: ({ ocupadas }) => ocupadas },
  { header: 'Lugar', cell: lugar },
]

/** Los depósitos de autopartes con sus estanterías (§6.4). Las arma quien organiza los espacios. */
export function DepositosPage() {
  const puedeEditar = useCan('stock.configurar_deposito')
  const [edicion, setEdicion] = useState<{
    deposito: Deposito
    estanteria: Estanteria | null
  } | null>(null)
  const depositos = useQuery({
    queryKey: ['stock', 'depositos'],
    queryFn: async () => (await fetchDepositos()).data,
  })

  return (
    <Screen title="Estanterías" lead="Las estanterías de cada depósito y cuánto lugar les queda.">
      {depositos.isPending ? <LoadingState /> : null}
      {depositos.isError ? (
        <QueryProblem error={depositos.error} onRetry={() => void depositos.refetch()} />
      ) : null}
      {depositos.data?.length === 0 ? (
        <EmptyState
          title="Ninguna ubicación guarda autopartes"
          description="Se marca en Zonas y sectores, al editar la ubicación."
        />
      ) : null}
      {depositos.data?.map((deposito) => (
        <section key={deposito.uuid} className="deposito" aria-label={deposito.nombre}>
          <header>
            <h2>{deposito.nombre}</h2>
            {puedeEditar ? (
              <Button
                aria-label={`Agregar estantería en ${deposito.nombre}`}
                onClick={() => {
                  setEdicion({ deposito, estanteria: null })
                }}
              >
                Agregar estantería
              </Button>
            ) : null}
          </header>
          {deposito.estanterias.length === 0 ? (
            <p>Todavía no tiene estanterías cargadas.</p>
          ) : (
            <DataTable
              label={`Estanterías de ${deposito.nombre}`}
              columns={
                puedeEditar
                  ? [
                      ...COLUMNAS,
                      {
                        header: 'Cambiar',
                        cell: (estanteria) => (
                          <Button
                            aria-label={`Editar ${estanteria.nombre}`}
                            onClick={() => {
                              setEdicion({ deposito, estanteria })
                            }}
                          >
                            Editar
                          </Button>
                        ),
                      },
                    ]
                  : COLUMNAS
              }
              rows={deposito.estanterias}
              rowKey={({ uuid }) => uuid}
            />
          )}
        </section>
      ))}
      {edicion === null ? null : (
        <EstanteriaDialog
          {...edicion}
          onClose={() => {
            setEdicion(null)
          }}
        />
      )}
    </Screen>
  )
}
