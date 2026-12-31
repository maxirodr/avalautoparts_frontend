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
import { comoConservacion, OPCIONES_DE_ESTADO, opcionesDeEstanteria } from './estanterias'
import { SumarFotos } from './SumarFotos'
import { CLAVE_DEPOSITO } from './useRecibir'

interface AltaDePiezaDialogProps {
  deposito: Deposito
  onClose: () => void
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
    mutationFn: (datos: DatosDeAlta & { caso: string }) =>
      darDeAltaPieza(deposito.uuid, {
        uuid,
        caso: datos.caso,
        pieza_catalogo: datos.pieza_catalogo,
        estado_conservacion: comoConservacion(datos.estado_conservacion),
        observacion: datos.observacion === '' ? null : datos.observacion,
        estanteria: datos.estanteria === '' ? null : datos.estanteria,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CLAVE_DEPOSITO })
      await queryClient.invalidateQueries({ queryKey: ['stock', 'depositos'] })
    },
    onError: (error) => {
      showServerError(error, form.setError, CAMPOS_DE_ALTA)
    },
  })

  return (
    <Dialog
      title="Dar de alta una pieza"
      description="Sin oblea, la pieza se identifica por el RP del vehículo del que salió."
      onClose={onClose}
      closeLabel={alta.isSuccess ? 'Cerrar' : 'Cancelar'}
    >
      {alta.isSuccess ? (
        <div className="dialog__form">
          <FormMessage
            tone="success"
            message={
              alta.data.message ?? `Quedó dada de alta como ${alta.data.data.identificacion}.`
            }
          />
          <SumarFotos pieza={alta.data.data.uuid} yaTiene={0} />
        </div>
      ) : (
        <>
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
                  alta.mutate({ ...datos, caso: vehiculo.caso_uuid })
                })(event)
              }}
            >
              <p>
                <strong>RP {vehiculo.rp}</strong>
                {vehiculo.vehiculo === null ? null : ` ${vehiculo.vehiculo}`}
              </p>
              <SelectField
                label="La pieza"
                placeholder="Elegí la pieza"
                options={vehiculo.piezas.map(({ uuid: valor, nombre, con_documentacion }) => ({
                  value: valor,
                  label: con_documentacion ? nombre : `${nombre} · sin documentación`,
                }))}
                error={errors.pieza_catalogo?.message}
                {...form.register('pieza_catalogo')}
              />
              <SelectField
                label="Estado"
                placeholder="Sin calificar"
                options={OPCIONES_DE_ESTADO}
                {...form.register('estado_conservacion')}
              />
              <TextAreaField
                label="Observación"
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
              <FormMessage message={errors.root?.server?.message} />
              <div className="dialog__actions">
                <Button type="submit" className="button--primary" disabled={alta.isPending}>
                  {alta.isPending ? 'Guardando…' : 'Dar de alta'}
                </Button>
              </div>
            </form>
          )}
        </>
      )}
    </Dialog>
  )
}
