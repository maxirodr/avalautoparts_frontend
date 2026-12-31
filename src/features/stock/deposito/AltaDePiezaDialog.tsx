import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import type { Deposito } from '../depositos/depositosApi'
import { CAMPOS_DE_ALTA, esquemaDeAlta, type DatosDeAlta } from './altaForm'
import { BuscarVehiculoDeAlta } from './BuscarVehiculoDeAlta'
import { darDeAltaPieza, type OpcionesDeAlta } from './depositoApi'
import { opcionesDeEstanteria } from './estanterias'
import { SumarFotos } from './SumarFotos'
import { CLAVE_DEPOSITOS } from './useDepositoDeTrabajo'
import { CLAVE_DEPOSITO } from './useRecibir'

interface AltaDePiezaDialogProps {
  deposito: Deposito
  onClose: () => void
}

/** Cómo se lee cada pieza del catálogo para ese vehículo: si lleva documentación y si ya hay alguna. */
function comoOpcion({
  uuid,
  nombre,
  con_documentacion,
  en_stock,
}: OpcionesDeAlta['piezas'][number]) {
  const partes = [
    nombre,
    con_documentacion ? null : 'sin documentación',
    en_stock === 0 ? null : `ya hay ${String(en_stock)} en el stock`,
  ]
  return { value: uuid, label: partes.filter((parte) => parte !== null).join(' · ') }
}

/** Dar de alta una pieza (§6.4): con o sin documentación, desde la misma pantalla. */
export function AltaDePiezaDialog({ deposito, onClose }: AltaDePiezaDialogProps) {
  const queryClient = useQueryClient()
  const [uuid] = useState(() => crypto.randomUUID())
  const [vehiculo, setVehiculo] = useState<OpcionesDeAlta | null>(null)
  const form = useZodForm(esquemaDeAlta, {
    defaultValues: { pieza_catalogo: '', estado_conservacion: '', observacion: '', estanteria: '' },
  })
  const { errors } = form.formState
  const alta = useMutation({
    mutationFn: (datos: DatosDeAlta & { rp: number }) =>
      darDeAltaPieza(deposito.uuid, {
        uuid,
        rp: datos.rp,
        pieza_catalogo: datos.pieza_catalogo,
        estado_conservacion: datos.estado_conservacion,
        observacion: datos.observacion === '' ? null : datos.observacion,
        estanteria: datos.estanteria === '' ? null : datos.estanteria,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CLAVE_DEPOSITO })
      await queryClient.invalidateQueries({ queryKey: CLAVE_DEPOSITOS })
    },
    onError: (error) => {
      showServerError(error, form.setError, CAMPOS_DE_ALTA)
    },
  })

  if (alta.isSuccess) {
    const { data: nueva, message } = alta.data
    return (
      <Dialog title="Dar de alta una pieza" onClose={onClose} closeLabel="Cerrar">
        <div className="dialog__form">
          <FormMessage tone="success" message={message ?? 'Pieza dada de alta.'} />
          <p className="alta-de-pieza__resultado">
            <strong>{nueva.nombre}</strong>
            <span className="pieza-de-deposito__identificacion">
              {nueva.con_documentacion
                ? nueva.identificacion
                : `${nueva.identificacion} · sin documentación`}
            </span>
            <span>{nueva.donde}</span>
          </p>
          <SumarFotos pieza={nueva.uuid} yaTiene={0} />
        </div>
      </Dialog>
    )
  }
  return (
    <Dialog
      title="Dar de alta una pieza"
      description="Elegí el vehículo del que salió y la pieza del catálogo. Sin oblea, la pieza se identifica por el RP de ese vehículo."
      onClose={onClose}
    >
      <BuscarVehiculoDeAlta
        onEncontrado={(opciones) => {
          setVehiculo(opciones)
          form.setValue('pieza_catalogo', '')
        }}
      />
      {vehiculo === null ? null : (
        <form
          className="dialog__form"
          noValidate
          onSubmit={(event) => {
            void form.handleSubmit((datos) => {
              alta.mutate({ ...datos, rp: vehiculo.rp })
            })(event)
          }}
        >
          <p>
            <strong>RP {vehiculo.rp}</strong>
            {vehiculo.vehiculo === '' ? null : ` ${vehiculo.vehiculo}`}
          </p>
          <SelectField
            label="La pieza"
            placeholder="Elegí la pieza"
            options={vehiculo.piezas.map(comoOpcion)}
            error={errors.pieza_catalogo?.message}
            {...form.register('pieza_catalogo')}
          />
          <SelectField
            label="Estado"
            placeholder="Elegí el estado"
            options={vehiculo.estados.map(({ valor, etiqueta }) => ({
              value: valor,
              label: etiqueta,
            }))}
            error={errors.estado_conservacion?.message}
            {...form.register('estado_conservacion')}
          />
          <TextAreaField
            label="Observación (opcional)"
            hint="En los motores, incluye girarlos."
            rows={2}
            error={errors.observacion?.message}
            {...form.register('observacion')}
          />
          <SelectField
            label="Su lugar en la estantería (opcional)"
            placeholder="Todavía sin estantería"
            options={opcionesDeEstanteria([deposito])}
            error={errors.estanteria?.message}
            {...form.register('estanteria')}
          />
          <p className="field__hint">Las fotos, hasta tres, se sacan al guardarla.</p>
          <FormMessage message={errors.root?.server?.message} />
          <div className="dialog__actions">
            <Button
              type="submit"
              className="button--primary button--large"
              disabled={alta.isPending}
            >
              {alta.isPending ? 'Guardando…' : 'Dar de alta'}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
