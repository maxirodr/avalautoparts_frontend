import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useDraftRef } from '@/shared/forms/draftRef'
import { clearDraft, loadDraft } from '@/shared/forms/draftStorage'
import { mensajeGeneral } from '@/shared/forms/mensajeGeneral'
import { useDraftAutosave } from '@/shared/forms/useDraftAutosave'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { DatosDeLaPieza } from '../deposito/DatosDeLaPieza'
import {
  cargaDeRecepcionSchema,
  lineasParaMandar,
  loQueFalta,
  respuestaDe,
  VERSION_DE_LA_RECEPCION,
  type CargaDeRecepcion,
  type Respuesta,
} from './recepcionDeRemito'
import { comoPieza } from './remito'
import { recibirRemito, type Remito } from './remitosApi'
import { useRemitoActualizado } from './useRemitoActualizado'

interface RecibirRemitoProps {
  remito: Remito
  onListo: (mensaje: string | null) => void
}

const VACIA: CargaDeRecepcion = { lineas: {} }

/**
 * La recepción en destino (§6.4): de cada pieza se dice si llegó o no, y el remito se confirma entero. Lo que se
 * va marcando queda guardado en el equipo: si se corta la señal o se cierra la pantalla, no se pierde.
 */
export function RecibirRemito({ remito, onListo }: RecibirRemitoProps) {
  const actualizar = useRemitoActualizado()
  const ref = useDraftRef('recepcion_de_remito', remito.uuid)
  const [carga, setCarga] = useState<CargaDeRecepcion>(() =>
    ref === null
      ? VACIA
      : loadDraft(ref, {
          version: VERSION_DE_LA_RECEPCION,
          defaults: VACIA,
          schema: cargaDeRecepcionSchema,
        }),
  )
  const [revisada, setRevisada] = useState(false)
  const recibir = useMutation({
    mutationFn: () => recibirRemito(remito.uuid, lineasParaMandar(remito, carga)),
    onSuccess: ({ data, message }) => {
      if (ref !== null) clearDraft(ref)
      actualizar(data)
      onListo(message)
    },
  })
  useDraftAutosave(ref, carga, {
    version: VERSION_DE_LA_RECEPCION,
    delayMs: 200,
    // Es de quien está recibiendo, en este equipo: no hace falta la copia en el servidor.
    serverIntervalMs: 0,
    enabled: !recibir.isPending && !recibir.isSuccess && Object.keys(carga.lineas).length > 0,
  })
  const responder = (pieza: string, cambio: Partial<Respuesta>) => {
    setCarga((actual) => ({
      lineas: { ...actual.lineas, [pieza]: { ...respuestaDe(actual, pieza), ...cambio } },
    }))
  }
  const dichas = remito.lineas.filter(
    ({ pieza_uuid }) => respuestaDe(carga, pieza_uuid).llego !== null,
  ).length
  const completa = remito.lineas.every(
    ({ pieza_uuid }) => loQueFalta(respuestaDe(carga, pieza_uuid)) === null,
  )

  return (
    <section className="recibir" aria-label="Confirmar la recepción">
      <p className="cartel cartel--info">
        Confirmá pieza por pieza lo que bajó de la camioneta. Lo que no llegó queda como diferencia
        en el control de faltantes.
      </p>
      <Button
        className="button--large"
        onClick={() => {
          setCarga({
            lineas: Object.fromEntries(
              remito.lineas.map(({ pieza_uuid }) => [pieza_uuid, { llego: true, motivo: '' }]),
            ),
          })
        }}
      >
        Marcar que llegaron todas
      </Button>
      <ul className="piezas-de-deposito" aria-label="Piezas del remito">
        {remito.lineas.map((linea) => {
          const respuesta = respuestaDe(carga, linea.pieza_uuid)
          const falta = revisada ? loQueFalta(respuesta) : null
          return (
            <li key={linea.pieza_uuid} aria-label={linea.nombre} className="recibir__pieza">
              <DatosDeLaPieza pieza={comoPieza(linea)} />
              <div
                className="recibir__respuestas"
                role="radiogroup"
                aria-label={`¿Llegó ${linea.nombre}?`}
              >
                {[true, false].map((llego) => (
                  <label key={String(llego)} className="recibir__respuesta">
                    <input
                      type="radio"
                      name={`llego-${linea.pieza_uuid}`}
                      checked={respuesta.llego === llego}
                      onChange={() => {
                        responder(linea.pieza_uuid, { llego })
                      }}
                    />
                    {llego ? 'Llegó' : 'No llegó'}
                  </label>
                ))}
              </div>
              {respuesta.llego === false ? (
                <TextField
                  label="Qué pasó con la pieza"
                  autoComplete="off"
                  value={respuesta.motivo}
                  error={falta ?? undefined}
                  onChange={(event) => {
                    responder(linea.pieza_uuid, { motivo: event.target.value })
                  }}
                />
              ) : null}
              {respuesta.llego === null && falta !== null ? (
                <p className="field__error">{falta}</p>
              ) : null}
            </li>
          )
        })}
      </ul>
      <div className="deposito__acciones">
        <p className="deposito__cuenta" role="status">
          {`${String(dichas)} de ${String(remito.lineas.length)} piezas confirmadas`}
        </p>
        <FormMessage message={mensajeGeneral(recibir.error)} />
        <Button
          className="button--primary button--large button--block"
          disabled={recibir.isPending}
          onClick={() => {
            setRevisada(true)
            if (completa) recibir.mutate()
          }}
        >
          {recibir.isPending ? 'Confirmando…' : 'Confirmar la recepción'}
        </Button>
      </div>
    </section>
  )
}
