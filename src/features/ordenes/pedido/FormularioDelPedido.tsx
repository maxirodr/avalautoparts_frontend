import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { ValidationError } from '@/shared/api/apiErrors'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { nuevoUuid } from '@/shared/offline/uuid'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import type { Orden } from '../api/ordenesApi'
import { pedirDesarme, type OpcionesDelPedido } from '../api/pedidoApi'
import { enQueParte, nombreDeLaPieza } from '../textos'
import { AvisosDeLaPieza } from './AvisosDeLaPieza'
import { CamposDeLaOrden } from './CamposDeLaOrden'
import { ClienteEsperando } from './ClienteEsperando'
import { CAMPOS_DEL_PEDIDO, esquemaDelPedido, vacioEsNull, type DatosDelPedido } from './pedidoForm'
import { YaHayEnElDeposito } from './YaHayEnElDeposito'

/** La regla con la que el servidor avisa que ya hay una igual o equivalente en el depósito. */
const REGLA_STOCK_EXISTENTE = 'stock_existente'

interface FormularioDelPedidoProps {
  opciones: OpcionesDelPedido
  /** La pieza con la que se llegó, si sigue puesta en el vehículo. */
  piezaInicial: string
  consulta: string | null
  onPedido: (orden: Orden, mensaje: string | null) => void
  onConsultar: (pieza: string) => void
  /** El servidor avisó de stock que la lista todavía no mostraba: se vuelve a pedir. */
  onAvisoDeStock: () => void
}

/** El pedido de desarme (C.5): del mostrador al predio, sin pensar a quién mandarlo. */
export function FormularioDelPedido(props: FormularioDelPedidoProps) {
  const { opciones, piezaInicial, consulta, onPedido, onConsultar, onAvisoDeStock } = props
  const { pedir: pide, consultar: consultaPermitida } = opciones.puede
  const [uuid] = useState(() => nuevoUuid())
  /** La pieza por la que el servidor avisó al pedir, con su aviso. */
  const [avisada, setAvisada] = useState<{ pieza: string; mensaje: string } | null>(null)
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
  const avisoDelServidor = avisada !== null && avisada.pieza === elegida?.uuid ? avisada : null
  const yaHay =
    elegida !== undefined && (elegida.stock_existente !== null || avisoDelServidor !== null)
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
        // Con el aviso a la vista, apretar el botón es la decisión de seguir igual.
        seguir_igual: yaHay,
      }),
    onSuccess: ({ data, message }) => {
      onPedido(data, message)
    },
    onError: (error, datos) => {
      if (error instanceof ValidationError && error.rule === REGLA_STOCK_EXISTENTE) {
        setAvisada({ pieza: datos.pieza_uuid, mensaje: error.message })
        onAvisoDeStock()
        return
      }
      showServerError(error, form.setError, CAMPOS_DEL_PEDIDO)
    },
  })

  return (
    <form
      className="ordenes-form pedido"
      noValidate
      aria-label={pide ? 'Pedido de desarme' : 'Consulta al buscador'}
      onSubmit={(event) => {
        void form.handleSubmit((datos) => {
          pedir.mutate(datos)
        })(event)
      }}
    >
      <div className="pedido__campos">
        <SelectField
          label={pide ? 'Pieza que se pide' : 'Pieza por la que consultás'}
          placeholder="Elegí la pieza"
          options={opciones.piezas.map((pieza) => ({
            value: pieza.uuid,
            label: [nombreDeLaPieza(pieza), enQueParte(pieza.parte)]
              .filter((dato) => dato !== null)
              .join(' · '),
          }))}
          error={errors.pieza_uuid?.message}
          {...form.register('pieza_uuid')}
        />
        {elegida === undefined ? null : <AvisosDeLaPieza pieza={elegida} />}
        {elegida !== undefined && yaHay ? (
          <YaHayEnElDeposito
            stock={elegida.stock_existente}
            mensaje={avisoDelServidor?.mensaje ?? null}
          />
        ) : null}
        {pide ? <CamposDeLaOrden opciones={opciones} form={form} /> : null}
      </div>
      {pide ? (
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
      ) : null}
      <div className="pedido__pie">
        <FormMessage message={errors.root?.server?.message} />
        <div className="consulta__acciones">
          {pide ? (
            <Button
              type="submit"
              className="button--primary button--large"
              disabled={pedir.isPending || bloqueado}
            >
              {pedir.isPending
                ? 'Enviando…'
                : yaHay
                  ? 'Seguir igual: enviar la orden al predio'
                  : 'Enviar la orden al predio'}
            </Button>
          ) : null}
          {consultaPermitida ? (
            <Button
              className={pide ? 'button--large' : 'button--primary button--large'}
              disabled={elegida === undefined}
              onClick={() => {
                if (elegida !== undefined) onConsultar(elegida.uuid)
              }}
            >
              Consultar al buscador
            </Button>
          ) : null}
        </div>
        {pide ? (
          <p className="ordenes-donde">
            La orden va del vendedor al desarmador, directo. El sistema la encamina según dónde está
            el vehículo y qué pieza es.
          </p>
        ) : (
          <p className="ordenes-donde">
            La consulta le llega al buscador del lugar donde está el vehículo.
          </p>
        )}
      </div>
    </form>
  )
}
