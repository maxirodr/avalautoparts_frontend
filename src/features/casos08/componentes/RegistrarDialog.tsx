import { useWatch } from 'react-hook-form'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { registrar, type Valor } from '../api/casos08Api'
import { useRegistrar } from '../useCasos08'
import { esquemaDe, sePide, type Campo } from './campos'

/** Una carga del expediente: qué se registra, qué se pide y a dónde va. */
export interface Carga {
  titulo: string
  descripcion?: string
  parte: string
  method?: 'POST' | 'PUT'
  campos: readonly Campo[]
  accion?: string
}

interface RegistrarDialogProps {
  caso: string
  carga: Carga
  onClose: () => void
  onDone: (mensaje: string) => void
}

export function RegistrarDialog({ caso, carga, onClose, onDone }: RegistrarDialogProps) {
  const { titulo, descripcion, parte, method = 'POST', campos, accion = 'Guardar' } = carga
  const form = useZodForm(esquemaDe(campos), {
    defaultValues: Object.fromEntries(
      campos.map(({ nombre, tipo, inicial = '' }) => [
        nombre,
        tipo === 'archivo' ? undefined : inicial,
      ]),
    ),
  })
  const valores = useWatch({ control: form.control })
  const guardar = useRegistrar(caso, (cargados: Record<string, Valor>) =>
    registrar(caso, { parte, method, valores: cargados }),
  )
  const onSubmit = form.handleSubmit((cargados) => {
    guardar.mutate(cargados, {
      onSuccess: ({ message }) => {
        onDone(message ?? 'Quedó guardado.')
      },
      onError: (error) => {
        showServerError(
          error,
          form.setError,
          campos.map(({ nombre }) => nombre),
        )
      },
    })
  })
  const { errors } = form.formState

  return (
    <Dialog
      title={titulo}
      {...(descripcion === undefined ? {} : { description: descripcion })}
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        {campos
          .filter((campo) => sePide(campo, valores))
          .map((campo) => (
            <CampoDeCarga
              key={campo.nombre}
              campo={campo}
              error={errors[campo.nombre]?.message}
              registro={form.register(campo.nombre)}
            />
          ))}
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={guardar.isPending}>
            {guardar.isPending ? 'Guardando…' : accion}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

interface CampoDeCargaProps {
  campo: Campo
  error: string | undefined
  registro: ReturnType<ReturnType<typeof useZodForm>['register']>
}

function CampoDeCarga({ campo, error, registro }: CampoDeCargaProps) {
  const { tipo, opciones = [], opcional, largo, hint } = campo
  const label = opcional === true ? `${campo.label} (opcional)` : campo.label
  if (tipo === 'lista') {
    return (
      <SelectField
        label={label}
        placeholder="Elegí una opción"
        options={opciones}
        error={error}
        {...registro}
      />
    )
  }
  const propios = {
    texto: { type: 'text' },
    fecha: { type: 'date' },
    importe: { inputMode: 'decimal' },
    archivo: { type: 'file', accept: 'application/pdf,image/jpeg,image/png' },
  } as const
  return (
    <TextField
      label={label}
      error={error}
      hint={hint}
      maxLength={largo}
      {...propios[tipo]}
      {...registro}
    />
  )
}
