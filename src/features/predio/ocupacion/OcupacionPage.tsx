import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { fetchOcupacion, type Ocupacion } from '../api/ocupacionApi'
import { RUTA_RECEPCIONES } from '../rutasDePredio'
import { DondeEsta } from './DondeEsta'
import { PorIdentificar } from './PorIdentificar'
import { PredioEnNumeros, type SectorAbierto } from './PredioEnNumeros'
import { VehiculosDelSectorDialog } from './VehiculosDelSectorDialog'
import './ocupacion.css'

/** Todos los predios en números, para planificar (§6.2). No es un plano. */
export function OcupacionPage() {
  const ocupacion = useQuery({
    queryKey: ['predio', 'ocupacion'],
    queryFn: async () => (await fetchOcupacion()).data,
  })
  const [abierto, setAbierto] = useState<SectorAbierto | null>(null)

  return (
    <Screen
      title="El predio hoy"
      lead="Cuánto hay en cada sector y dónde entra el próximo."
      actions={
        <Link className="button-link" to={RUTA_RECEPCIONES}>
          Recepciones del día
        </Link>
      }
      foot="Un vehículo marcado para compactar ocupa su lugar hasta que se lo llevan."
    >
      <DondeEsta />
      {ocupacion.isPending ? <LoadingState /> : null}
      {ocupacion.isError ? (
        <QueryProblem error={ocupacion.error} onRetry={() => void ocupacion.refetch()} />
      ) : null}
      {ocupacion.data === undefined ? null : (
        <>
          <Resumen resumen={ocupacion.data.resumen} />
          {ocupacion.data.resumen.sin_identificar > 0 ? <PorIdentificar /> : null}
          {ocupacion.data.predios.length === 0 ? (
            <EmptyState
              title="Todavía no hay sectores cargados"
              description="Cargá las zonas y los sectores de cada predio para ver cómo está ocupado."
            />
          ) : (
            ocupacion.data.predios.map((predio) => (
              <PredioEnNumeros key={predio.uuid} predio={predio} onAbrir={setAbierto} />
            ))
          )}
        </>
      )}
      {abierto === null ? null : (
        <VehiculosDelSectorDialog
          sector={abierto}
          onClose={() => {
            setAbierto(null)
          }}
        />
      )}
    </Screen>
  )
}

function Resumen({ resumen }: { resumen: Ocupacion['resumen'] }) {
  const numeros = [
    ['Ocupado', `${String(resumen.porcentaje_ocupado)} %`],
    ['Vehículos estacionados', resumen.ocupados],
    ['Lugares libres', resumen.libres],
    ['Recibidos hoy', resumen.recibidos_hoy],
    ['Sin identificar', resumen.sin_identificar],
  ] as const
  return (
    <dl className="ocupacion__resumen" aria-label="Todos los predios juntos">
      {numeros.map(([nombre, valor]) => (
        <div key={nombre}>
          <dt>{nombre}</dt>
          <dd>{valor}</dd>
        </div>
      ))}
    </dl>
  )
}
