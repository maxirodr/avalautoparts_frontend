import { useState } from 'react'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { useContinuarRp, useNumeracion } from '../hooks/useCambio'

/** Los límites de ContinuarRpRequest: entero de 1 a 999.999.999. */
const formSchema = z.object({
  siguiente: z
    .string()
    .trim()
    .regex(/^\d{1,9}$/, 'El RP es un número entero.')
    .transform(Number)
    .refine((numero) => numero >= 1, 'El RP es un número entero.'),
})

/** El día del cambio: desde qué número sigue el RP de los casos nuevos. */
export function DiaDelCambioPage() {
  const numeracion = useNumeracion()
  const continuar = useContinuarRp()
  const [pedido, setPedido] = useState<number | null>(null)
  const form = useZodForm(formSchema, { defaultValues: { siguiente: '' } })
  const { errors } = form.formState

  const onSubmit = form.handleSubmit(({ siguiente }) => {
    continuar.reset()
    setPedido(siguiente)
  })
  const guardar = (siguiente: number) => {
    continuar.mutate(siguiente, {
      onSuccess: () => {
        form.reset({ siguiente: '' })
      },
      onError: (error) => {
        showServerError(error, form.setError, ['siguiente'])
      },
      onSettled: () => {
        setPedido(null)
      },
    })
  }

  return (
    <section className="importacion-tarea" aria-labelledby="importacion-rp">
      <h2 id="importacion-rp">Día del cambio</h2>
      {numeracion.isPending ? <LoadingState label="Cargando la numeración…" /> : null}
      {numeracion.isError ? (
        <QueryProblem error={numeracion.error} onRetry={() => void numeracion.refetch()} />
      ) : null}
      {numeracion.data === undefined ? null : (
        <dl className="importacion-conteos" aria-label="Numeración del RP">
          <div>
            <dt>Mayor RP cargado</dt>
            <dd>{numeracion.data.mayor_cargado ?? 'Ninguno'}</dd>
          </div>
          <div>
            <dt>Próximo caso nuevo</dt>
            <dd>{numeracion.data.siguiente}</dd>
          </div>
        </dl>
      )}
      <p>Ningún RP cargado se renumera: el número nuevo tiene que ser mayor que el último usado.</p>
      <FormMessage tone="success" message={continuar.data?.message} />
      <form
        className="importacion-formulario"
        noValidate
        onSubmit={(event) => void onSubmit(event)}
      >
        <TextField
          label="El RP sigue desde"
          inputMode="numeric"
          error={errors.siguiente?.message}
          {...form.register('siguiente')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="importacion-acciones">
          <Button type="submit" className="button--primary" disabled={continuar.isPending}>
            Guardar
          </Button>
        </div>
      </form>
      {pedido === null ? null : (
        <ConfirmDialog
          title="Fijar desde dónde sigue el RP"
          description={`El próximo caso nuevo va a recibir el RP ${String(pedido)}. No se vuelve atrás.`}
          confirmLabel="Sí, fijarlo"
          pending={continuar.isPending}
          error={undefined}
          onConfirm={() => {
            guardar(pedido)
          }}
          onClose={() => {
            setPedido(null)
          }}
        />
      )}
    </section>
  )
}
