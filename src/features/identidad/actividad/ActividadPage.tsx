import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { ValidationError } from '@/shared/api/apiErrors'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import type { SelectOption } from '@/shared/ui/SelectField'
import { SideFilter } from '@/shared/ui/SideFilter'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { exportarActividad, type FiltrosDeActividad as Filtros } from './actividadApi'
import { ActividadTabla } from './ActividadTabla'
import { FiltrosDeActividad } from './FiltrosDeActividad'
import { useActividad, usePersonasDelFiltro } from './useActividad'

const TODA = 'toda'
const INICIAL: Filtros = {
  categoria: 'excepciones',
  persona: '',
  accion: '',
  resultado: '',
  desde: '',
  hasta: '',
}

/** Registro de actividad (C.11): qué hizo cada quién y cuándo, con las excepciones primero. */
export function ActividadPage() {
  const [filtros, setFiltros] = useState(INICIAL)
  const [pagina, setPagina] = useState(1)
  const [persona, setPersona] = useState<SelectOption | null>(null)
  const actividad = useActividad(filtros, pagina)
  const exportar = useMutation({ mutationFn: exportarActividad })
  const registros = actividad.data?.items ?? []
  const personas = usePersonasDelFiltro(registros, persona)
  const { error } = actividad
  const errorDeFechas = error instanceof ValidationError ? error.fieldErrors.hasta?.[0] : undefined

  const cambiar = (cambio: Partial<Filtros>) => {
    exportar.reset()
    if (cambio.persona !== undefined) {
      setPersona(personas.find(({ value }) => value === cambio.persona) ?? null)
    }
    setFiltros({ ...filtros, ...cambio })
    setPagina(1)
  }

  return (
    <Screen
      title="Registro de actividad"
      lead="Qué hizo cada quién y cuándo · las excepciones siempre dejan huella"
      foot="El registro guarda cada movimiento —incluidos los ingresos al sistema y desde dónde—, se consulta y se exporta."
      actions={
        <Button
          className="button--primary"
          disabled={exportar.isPending || !actividad.isSuccess}
          onClick={() => {
            exportar.mutate(filtros)
          }}
        >
          {exportar.isPending ? 'Exportando…' : 'Exportar a Excel'}
        </Button>
      }
      side={
        <SideFilter
          title="Qué mostrar"
          value={filtros.categoria === '' ? TODA : filtros.categoria}
          onChange={(categoria) => {
            cambiar({ categoria: categoria === TODA ? '' : categoria })
          }}
          options={[
            { value: 'excepciones', label: 'Solo excepciones' },
            { value: TODA, label: 'Toda la actividad' },
            { value: 'ingresos', label: 'Ingresos al sistema' },
          ]}
        />
      }
    >
      <FiltrosDeActividad
        filtros={filtros}
        personas={personas}
        onChange={cambiar}
        errorDeFechas={errorDeFechas}
      />
      <FormMessage message={exportar.error?.message} />
      {actividad.isPending ? <LoadingState label="Cargando la actividad…" /> : null}
      {error !== null && errorDeFechas === undefined ? (
        <QueryProblem error={error} onRetry={() => void actividad.refetch()} />
      ) : null}
      {actividad.isSuccess && registros.length === 0 ? (
        <EmptyState title="No hay actividad con esos filtros" />
      ) : null}
      {registros.length > 0 ? <ActividadTabla registros={registros} /> : null}
      <Pagination page={pagina} lastPage={actividad.data?.lastPage ?? 1} onChange={setPagina} />
    </Screen>
  )
}
