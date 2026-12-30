import { useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { TipoDePlanilla } from '../api/corridasApi'
import { useSubirPlanilla, useTipos } from '../hooks/useImportacion'
import { rutaDeLaCorrida } from '../rutasDeImportacion'
import { ColumnasEsperadas } from './ColumnasEsperadas'
import { ARCHIVOS_ACEPTADOS, CAMPOS_DE_LA_SUBIDA, subirSchema } from './subirSchema'

/** Subir la planilla: queda la vista previa fila por fila, sin cargar nada todavía. */
export function SubirPlanillaPage() {
  const tipos = useTipos()

  return (
    <section className="importacion-tarea" aria-labelledby="importacion-subir">
      <h2 id="importacion-subir">Subir planilla</h2>
      {tipos.isPending ? <LoadingState label="Cargando las planillas…" /> : null}
      {tipos.isError ? (
        <QueryProblem error={tipos.error} onRetry={() => void tipos.refetch()} />
      ) : null}
      {tipos.data?.length === 0 ? (
        <EmptyState
          title="Todavía no hay planillas para importar"
          description="Cada planilla se habilita con la entrega que la usa."
        />
      ) : null}
      {tipos.data !== undefined && tipos.data.length > 0 ? (
        <FormularioDeSubida tipos={tipos.data} />
      ) : null}
    </section>
  )
}

const LUGAR = {
  predio: {
    label: 'Predio',
    placeholder: 'Elegí el predio',
    falta: 'Elegí de qué predio es la planilla.',
  },
  deposito: {
    label: 'Depósito',
    placeholder: 'Elegí el depósito',
    falta: 'Elegí en qué depósito están las piezas.',
  },
} as const

function FormularioDeSubida({ tipos }: { tipos: readonly TipoDePlanilla[] }) {
  const navigate = useNavigate()
  const subir = useSubirPlanilla()
  const form = useZodForm(subirSchema, {
    defaultValues: { tipo: '', ubicacion: '', desde: '', hoja: '' },
  })
  const { errors } = form.formState
  const tipoElegido = useWatch({ control: form.control, name: 'tipo' })
  const elegido = tipos.find(({ tipo }) => tipo === tipoElegido)
  const lugar = elegido?.lugar ?? null

  const onSubmit = form.handleSubmit(({ tipo, ubicacion, desde, hoja, archivo }) => {
    if (lugar !== null && ubicacion === '') {
      form.setError('ubicacion', { type: 'required', message: LUGAR[lugar].falta })
      return
    }
    subir.mutate(
      {
        tipo,
        archivo,
        ubicacion: lugar === null || ubicacion === '' ? null : ubicacion,
        desde: elegido?.admite_desde === true && desde !== '' ? desde : null,
        hoja: hoja === '' ? null : hoja,
      },
      {
        onSuccess: ({ data }) => void navigate(rutaDeLaCorrida(data.uuid)),
        onError: (error) => {
          showServerError(error, form.setError, CAMPOS_DE_LA_SUBIDA)
        },
      },
    )
  })

  return (
    <form className="importacion-formulario" noValidate onSubmit={(event) => void onSubmit(event)}>
      <SelectField
        label="Qué planilla es"
        placeholder="Elegí la planilla"
        options={tipos.map(({ tipo, nombre }) => ({ value: tipo, label: nombre }))}
        error={errors.tipo?.message}
        {...form.register('tipo', {
          // El lugar elegido es de la planilla anterior: con otra planilla se vuelve a elegir.
          onChange: () => {
            form.setValue('ubicacion', '')
          },
        })}
      />
      {lugar === null || elegido === undefined ? null : (
        <SelectField
          label={LUGAR[lugar].label}
          placeholder={LUGAR[lugar].placeholder}
          options={elegido.lugares.map(({ uuid, nombre }) => ({ value: uuid, label: nombre }))}
          error={errors.ubicacion?.message}
          {...form.register('ubicacion')}
        />
      )}
      {elegido?.admite_desde === true ? (
        <TextField
          label="Traer desde"
          type="date"
          hint="Opcional. Las filas más viejas que esta fecha se saltean: no son errores."
          error={errors.desde?.message}
          {...form.register('desde')}
        />
      ) : null}
      <TextField
        label="Hoja"
        hint="Opcional: el nombre de la hoja, si el libro tiene varias. Sin nombre se lee la primera."
        error={errors.hoja?.message}
        {...form.register('hoja')}
      />
      <TextField
        label="Archivo"
        type="file"
        accept={ARCHIVOS_ACEPTADOS}
        hint="Excel (.xlsx o .xls) o .csv."
        error={errors.archivo?.message}
        {...form.register('archivo')}
      />
      {elegido === undefined ? null : <ColumnasEsperadas tipo={elegido} />}
      <FormMessage message={errors.root?.server?.message} />
      <div className="importacion-acciones">
        <Button type="submit" className="button--primary" disabled={subir.isPending}>
          {subir.isPending ? 'Leyendo la planilla…' : 'Subir y ver la vista previa'}
        </Button>
      </div>
    </form>
  )
}
