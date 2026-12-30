import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import { TextField } from '@/shared/ui/TextField'
import type { Deposito } from '../depositos/depositosApi'
import { pegarOblea, ubicarPieza, type PiezaDeDeposito } from './depositoApi'
import { comoConservacion, OPCIONES_DE_ESTADO, opcionesDeEstanteria } from './estanterias'
import { MomentosDeLaPieza, ObleaQueLeCorresponde, TramiteQueFalta } from './ObleaDeLaPieza'
import { PoliticasDeLaOblea } from './PoliticasDeLaOblea'
import { CAMPOS_DE_ETIQUETADO, esquemaDeEtiquetado, type Etiquetado } from './recibirYEtiquetarForm'
import { SumarFotos } from './SumarFotos'
import { CLAVE_DEPOSITO } from './useRecibir'

interface RecibirYEtiquetarProps {
  pieza: PiezaDeDeposito
  deposito: Deposito
  ubica: boolean
  pega: boolean
  onListo: (mensaje: string | null) => void
}

/** Recibir y etiquetar (C.4): la oblea que le corresponde, su lugar en la estantería y su estado. */
export function RecibirYEtiquetar({ pieza, deposito, ubica, pega, onListo }: RecibirYEtiquetarProps) {
  const queryClient = useQueryClient()
  const sePega = pega && pieza.oblea?.se_puede_pegar === true && !pieza.oblea.pegada
  const [intento, setIntento] = useState(() => crypto.randomUUID())
  const [aviso, setAviso] = useState<string | null>(null)
  const yaPegada = useRef(false)
  const form = useZodForm(esquemaDeEtiquetado(ubica), {
    defaultValues: {
      codigo: '',
      estanteria: '',
      estado_conservacion: pieza.estado_conservacion ?? '',
      observacion: pieza.observacion ?? '',
    },
  })
  const { errors } = form.formState
  const confirmar = useMutation({
    mutationFn: async (datos: Etiquetado) => {
      let mensaje: string | null = null
      if (sePega && datos.codigo !== '' && !yaPegada.current) {
        mensaje = (await pegarOblea(pieza.uuid, datos.codigo, intento)).message
        yaPegada.current = true
      }
      if (!ubica) return mensaje
      const ubicada = await ubicarPieza(pieza.uuid, {
        estanteria: datos.estanteria,
        estado_conservacion: comoConservacion(datos.estado_conservacion),
        observacion: datos.observacion === '' ? null : datos.observacion,
      })
      return ubicada.message
    },
    onSuccess: async (mensaje) => {
      await queryClient.invalidateQueries({ queryKey: CLAVE_DEPOSITO })
      await queryClient.invalidateQueries({ queryKey: ['stock', 'depositos'] })
      onListo(mensaje)
    },
    onError: (error) => {
      showServerError(error, form.setError, CAMPOS_DE_ETIQUETADO)
    },
  })

  return (
    <article className="etiquetar" aria-labelledby="recibir-y-etiquetar">
      <h2 id="recibir-y-etiquetar">Recibir y etiquetar</h2>
      <MomentosDeLaPieza pieza={pieza} />
      <section className="tarjeta" aria-label="La pieza">
        <span className="tarjeta__titulo">La pieza</span>
        <strong className="tarjeta__nombre">{pieza.nombre}</strong>
        <span>
          {pieza.rp === null ? null : <strong className="tarjeta__rp">RP {pieza.rp}</strong>}
          {pieza.vehiculo === null ? null : ` ${pieza.vehiculo}`}
        </span>
      </section>
      <ObleaQueLeCorresponde pieza={pieza} />
      <TramiteQueFalta pieza={pieza} />
      {pieza.solo_venta_directa ? (
        <p className="cartel cartel--alerta">Solo para venta directa: sin oblea no va a estantería</p>
      ) : null}
      <form
        className="etiquetar__form"
        noValidate
        onSubmit={form.handleSubmit((datos) => {
          confirmar.mutate(datos)
        })}
      >
        {sePega ? (
          <TextField
            label="Leer o tipear la oblea"
            autoComplete="off"
            error={errors.codigo?.message}
            {...form.register('codigo', {
              onChange: () => {
                setIntento(crypto.randomUUID())
              },
            })}
          />
        ) : null}
        {ubica ? (
          <>
            <SelectField
              label="Su lugar en la estantería"
              placeholder="Elegí la estantería"
              options={opcionesDeEstanteria([deposito])}
              error={errors.estanteria?.message}
              {...form.register('estanteria')}
            />
            <SelectField
              label="Estado"
              placeholder="Sin calificar"
              options={OPCIONES_DE_ESTADO}
              error={errors.estado_conservacion?.message}
              {...form.register('estado_conservacion')}
            />
            <TextAreaField
              label="Observación"
              hint="En los motores, incluye girarlos."
              rows={2}
              error={errors.observacion?.message}
              {...form.register('observacion')}
            />
            <SumarFotos pieza={pieza.uuid} yaTiene={pieza.fotos} />
          </>
        ) : null}
        <FormMessage message={errors.root?.server?.message} />
        <FormMessage tone="success" message={aviso} />
        {ubica || sePega ? (
          <Button
            type="submit"
            className="button--primary button--large button--block"
            disabled={confirmar.isPending}
          >
            {ubica ? 'Confirmar y ubicar' : 'Pegar la oblea'}
          </Button>
        ) : null}
      </form>
      {pega ? <PoliticasDeLaOblea pieza={pieza} onListo={setAviso} /> : null}
      <p className="etiquetar__pie">Queda registrado quién le pegó la oblea y quién la ubicó.</p>
    </article>
  )
}
