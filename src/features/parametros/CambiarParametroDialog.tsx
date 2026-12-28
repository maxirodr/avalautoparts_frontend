import { useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { guardarParametro, type CambioDeParametro, type Parametro } from './parametrosApi'
import { parametrosKey } from './parametrosKey'
import { comoSeEscribe, leerValor } from './valorDelParametro'

const COMO_ESCRIBIRLO: Record<Parametro['tipo'], string> = {
  dinero: 'Escribí el importe así: 320.000,50',
  dias: 'Escribí cuántos días, sin decimales.',
  dias_habiles: 'Escribí cuántos días hábiles, sin decimales.',
  entero: 'Escribí un número sin decimales.',
  porcentaje: 'Escribí el porcentaje, por ejemplo 12,5.',
  booleano: 'Elegí una opción.',
  hora: 'Elegí la hora.',
  lista: 'Escribí los números separados por comas.',
}

interface CambiarParametroDialogProps {
  parametro: Parametro
  onClose: () => void
  onDone: (mensaje: string) => void
}

/** Un valor nuevo rige desde que se guarda; lo que ya se había pactado no se recalcula. */
export function CambiarParametroDialog(props: CambiarParametroDialogProps) {
  const { parametro, onClose, onDone } = props
  const { tipo, clave, descripcion } = parametro
  const queryClient = useQueryClient()
  const esquema = z
    .object({ valor: z.string(), motivo: z.string().trim().max(255) })
    .transform(({ valor, motivo }, contexto): CambioDeParametro => {
      const leido = leerValor(tipo, valor)
      if (leido !== null) return { valor: leido, motivo: motivo === '' ? null : motivo }
      contexto.addIssue({ code: 'custom', path: ['valor'], message: COMO_ESCRIBIRLO[tipo] })
      return z.NEVER
    })
  const form = useZodForm(esquema, {
    defaultValues: { valor: comoSeEscribe(parametro), motivo: '' },
  })
  const guardar = useMutation({
    mutationFn: (cambio: CambioDeParametro) => guardarParametro(clave, cambio),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: parametrosKey }),
  })
  const { errors } = form.formState
  const onSubmit = form.handleSubmit((cambio) => {
    guardar.mutate(cambio, {
      onSuccess: ({ message }) => {
        onDone(message ?? 'Se guardó el valor.')
      },
      onError: (error) => {
        showServerError(error, form.setError, ['valor', 'motivo'])
      },
    })
  })
  const valor = { label: 'Valor', error: errors.valor?.message, ...form.register('valor') }

  return (
    <Dialog title="Cambiar el valor" description={descripcion} onClose={onClose}>
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        {tipo === 'booleano' ? (
          <SelectField
            placeholder="Elegí una opción"
            options={[
              { value: 'si', label: 'Sí' },
              { value: 'no', label: 'No' },
            ]}
            {...valor}
          />
        ) : (
          <TextField
            hint={COMO_ESCRIBIRLO[tipo]}
            {...(tipo === 'hora' ? { type: 'time' } : { inputMode: 'decimal' })}
            {...valor}
          />
        )}
        <TextField
          label="Motivo (opcional)"
          error={errors.motivo?.message}
          {...form.register('motivo')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={guardar.isPending}>
            {guardar.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
