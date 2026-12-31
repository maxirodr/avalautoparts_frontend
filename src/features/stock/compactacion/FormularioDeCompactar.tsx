import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import {
  marcarParaCompactar,
  type Compactacion,
  type DesdeDonde,
  type ParteACompactar,
  type UnidadConDetalle,
} from './compactacionApi'
import { EstadoDeLaMarca } from './EstadoDeLaMarca'
import { Pendientes } from './Pendientes'
import { claveDeLaUnidad, nombreDeLaUnidad, queParte } from './textos'

/** El mismo tope que el servidor. */
const MOTIVO_MAXIMO = 500

const esquema = (obligatorio: boolean) =>
  z.object({
    motivo: z
      .string()
      .trim()
      .min(obligatorio ? 1 : 0, 'Decí por qué se compacta: el motivo queda registrado.')
      .max(MOTIVO_MAXIMO, `Hasta ${String(MOTIVO_MAXIMO)} letras.`),
  })

interface FormularioDeCompactarProps {
  caso: string
  desde: DesdeDonde
  unidades: readonly UnidadConDetalle[]
  parte: ParteACompactar | null
  onListo: (compactacion: Compactacion, mensaje: string | null) => void
}

/** Qué se compacta, lo que tiene pendiente y el motivo. Del vehículo partido se elige la parte. */
export function FormularioDeCompactar(props: FormularioDeCompactarProps) {
  const { caso, desde, unidades, parte, onListo } = props
  const [unica] = unidades.length === 1 ? unidades : []
  const [clave, setClave] = useState(() => {
    const inicial = unica ?? unidades.find((candidata) => candidata.parte === parte)
    return inicial === undefined ? '' : claveDeLaUnidad(inicial)
  })
  const unidad = unidades.find((candidata) => claveDeLaUnidad(candidata) === clave)
  // Directo desde el patio o desde logística, siempre; desde la lista, cuando el servidor lo pide.
  const pideMotivo = desde !== 'lista' || unidad?.controles.pide_confirmacion_y_motivo === true
  const form = useZodForm(esquema(pideMotivo), { defaultValues: { motivo: '' } })
  const { errors } = form.formState
  const marcar = useMutation({
    mutationFn: ({ motivo }: { motivo: string }) =>
      marcarParaCompactar(caso, {
        desde,
        estructura: unidad?.estructura_uuid ?? null,
        confirmada: true,
        motivo: motivo === '' ? null : motivo,
      }),
    onSuccess: ({ data, message }) => {
      onListo(data, message)
    },
    onError: (error) => {
      showServerError(error, form.setError, ['motivo'])
    },
  })

  return (
    <form
      className="dialog__form"
      noValidate
      onSubmit={(event) => {
        void form.handleSubmit((datos) => {
          marcar.mutate(datos)
        })(event)
      }}
    >
      {unidades.length > 1 ? (
        <SelectField
          label="Qué parte se compacta"
          placeholder="Elegí el chasis o la cabina"
          options={unidades.map((opcion) => ({
            value: claveDeLaUnidad(opcion),
            label: `${queParte(opcion)} · ${opcion.donde_esta ?? 'sin ubicar'}`,
          }))}
          value={clave}
          onChange={(event) => {
            setClave(event.target.value)
          }}
        />
      ) : null}
      {unidades.length > 1 ? (
        <p className="compactacion__nota">
          El vehículo está partido: cada parte se compacta por separado.
        </p>
      ) : null}
      {unidad === undefined ? null : (
        <div className="compactacion__resumen">
          <p>
            <strong>{nombreDeLaUnidad(unidad)}</strong>
            {unidad.vehiculo === null ? null : ` · ${unidad.vehiculo}`}
          </p>
          <p>Está en {unidad.donde_esta ?? 'ningún lugar cargado'}.</p>
          {unidad.piezas.en_el_vehiculo === 0 ? null : (
            <p>
              {unidad.piezas.en_el_vehiculo === 1
                ? 'Todavía tiene 1 pieza puesta: se va con él.'
                : `Todavía tiene ${String(unidad.piezas.en_el_vehiculo)} piezas puestas: se van con él.`}
            </p>
          )}
          <Pendientes controles={unidad.controles} />
          {unidad.compactacion === null ? (
            <p className="compactacion__nota">
              Marcarlo no deja libre su lugar: lo sigue ocupando hasta que se lo lleven.
            </p>
          ) : (
            <EstadoDeLaMarca compactacion={unidad.compactacion} dondeEsta={unidad.donde_esta} />
          )}
        </div>
      )}
      {unidad?.compactacion !== null ? null : (
        <>
          <TextAreaField
            label={pideMotivo ? 'Por qué se compacta' : 'Por qué se compacta (opcional)'}
            rows={3}
            error={errors.motivo?.message}
            {...form.register('motivo')}
          />
          <FormMessage message={errors.root?.server?.message} />
          <div className="dialog__actions">
            <Button
              type="submit"
              className="button--danger button--large"
              disabled={marcar.isPending}
            >
              {marcar.isPending ? 'Marcándolo…' : 'Sí, marcarlo listo para compactar'}
            </Button>
          </div>
        </>
      )}
    </form>
  )
}
