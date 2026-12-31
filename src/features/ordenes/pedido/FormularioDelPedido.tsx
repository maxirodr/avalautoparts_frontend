import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { nuevoUuid } from '@/shared/offline/uuid'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import { TextField } from '@/shared/ui/TextField'
import type { Orden } from '../api/ordenesApi'
import { pedirDesarme, type OpcionesDelPedido } from '../api/pedidoApi'
import { nombreDeLaPieza } from '../textos'
import { AvisosDeLaPieza } from './AvisosDeLaPieza'
import { ClienteEsperando } from './ClienteEsperando'
import { CAMPOS_DEL_PEDIDO, esquemaDelPedido, vacioEsNull, type DatosDelPedido } from './pedidoForm'

interface FormularioDelPedidoProps {
  opciones: OpcionesDelPedido
  /** La pieza con la que se llegó, si sigue puesta en el vehículo. */
  piezaInicial: string
  consulta: string | null
  onPedido: (orden: Orden, mensaje: string | null, pidioUrgente: boolean) => void
  /** Sin él, la persona no consulta al buscador. */
  onConsultar?: ((pieza: string) => void) | undefined
}

/** El pedido de desarme (C.5): del mostrador al predio, sin pensar a quién mandarlo. */
export function FormularioDelPedido(props: FormularioDelPedidoProps) {
  const { opciones, piezaInicial, consulta, onPedido, onConsultar } = props
  const pide = useCan('ordenes.crear')
  const [uuid] = useState(() => nuevoUuid())
  const form = useZodForm(esquemaDelPedido, {
    defaultValues: {
      pieza_uuid: opciones.piezas.some((pieza) => pieza.uuid === piezaInicial) ? piezaInicial : '',
      nota: '',
      cliente_nombre: '',
      sucursal_retiro_uuid: opciones.sucursal_retiro_uuid ?? '',
      dirigida_a_uuid: '',
      cliente_esperando: false,
      motivo_excepcion: '',
    },
  })
  const { errors } = form.formState
  const elegida = opciones.piezas.find((pieza) => pieza.uuid === form.watch('pieza_uuid'))
  const urgente = form.watch('cliente_esperando')
  const bloqueado = opciones.bloqueo !== null || elegida?.pedible === false
  const pedir = useMutation({
    mutationFn: (datos: DatosDelPedido) =>
      pedirDesarme({
        uuid,
        pieza_uuid: datos.pieza_uuid,
        cliente_esperando: datos.cliente_esperando,
        nota: vacioEsNull(datos.nota),
        cliente_nombre: vacioEsNull(datos.cliente_nombre),
        sucursal_retiro_uuid: vacioEsNull(datos.sucursal_retiro_uuid),
        dirigida_a_uuid: vacioEsNull(datos.dirigida_a_uuid),
        consulta_uuid: consulta,
        motivo_excepcion: vacioEsNull(datos.motivo_excepcion),
      }),
    onSuccess: ({ data, message }, datos) => {
      onPedido(data, message, datos.cliente_esperando)
    },
    onError: (error) => {
      showServerError(error, form.setError, CAMPOS_DEL_PEDIDO)
    },
  })

  return (
    <form
      className="ordenes-form pedido"
      noValidate
      aria-label="Pedido de desarme"
      onSubmit={(event) => {
        void form.handleSubmit((datos) => {
          pedir.mutate(datos)
        })(event)
      }}
    >
      <div className="pedido__campos">
        <SelectField
          label="Pieza que se pide"
          placeholder="Elegí la pieza"
          options={opciones.piezas.map((pieza) => ({
            value: pieza.uuid,
            label: nombreDeLaPieza(pieza),
          }))}
          error={errors.pieza_uuid?.message}
          {...form.register('pieza_uuid')}
        />
        {elegida === undefined ? null : <AvisosDeLaPieza pieza={elegida} />}
        <TextField
          label="Cliente que la espera (opcional)"
          error={errors.cliente_nombre?.message}
          {...form.register('cliente_nombre')}
        />
        <SelectField
          label="Sucursal donde la retira"
          placeholder="Sin definir todavía"
          options={opciones.sucursales_retiro.map(({ uuid: value, nombre }) => ({
            value,
            label: nombre,
          }))}
          error={errors.sucursal_retiro_uuid?.message}
          {...form.register('sucursal_retiro_uuid')}
        />
        <TextAreaField
          label="Nota para el desarmador (opcional)"
          hint="Por ejemplo: la quiere completa, con el vidrio y el burlete."
          rows={2}
          error={errors.nota?.message}
          {...form.register('nota')}
        />
        <SelectField
          label="Dirigirla a una persona (opcional)"
          placeholder="Al equipo que corresponda"
          options={opciones.personas.map(({ uuid: value, nombre }) => ({ value, label: nombre }))}
          error={errors.dirigida_a_uuid?.message}
          {...form.register('dirigida_a_uuid')}
        />
      </div>
      <div className="pedido__costado">
        <ClienteEsperando
          usadas={opciones.cliente_esperando.usadas}
          limite={opciones.cliente_esperando.limite}
          campo={form.register('cliente_esperando')}
        />
        {urgente || elegida?.necesita_autorizacion === true ? (
          <TextAreaField
            label="Motivo para quien autoriza (opcional)"
            hint="Lo lee el superior si el pedido necesita su autorización."
            rows={2}
            error={errors.motivo_excepcion?.message}
            {...form.register('motivo_excepcion')}
          />
        ) : null}
      </div>
      <div className="pedido__pie">
        <FormMessage message={errors.root?.server?.message} />
        <div className="consulta__acciones">
          {pide ? (
            <Button
              type="submit"
              className="button--primary button--large"
              disabled={pedir.isPending || bloqueado}
            >
              {pedir.isPending ? 'Enviando…' : 'Enviar la orden al predio'}
            </Button>
          ) : null}
          {onConsultar === undefined ? null : (
            <Button
              className="button--large"
              disabled={elegida === undefined}
              onClick={() => {
                if (elegida !== undefined) onConsultar(elegida.uuid)
              }}
            >
              Consultar al buscador
            </Button>
          )}
        </div>
        <p className="ordenes-donde">
          La orden va del vendedor al desarmador, directo. El sistema la encamina según dónde está
          el vehículo y qué pieza es.
        </p>
      </div>
    </form>
  )
}
