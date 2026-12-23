import { useState } from 'react'
import { cuando } from '@/shared/format/cuando'
import { fecha } from '@/shared/format/fecha'
import { ImprimirButton } from '@/shared/print/ImprimirButton'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import type { Posicion } from '../api/trasladosApi'
import { ChipDeEstado } from '../componentes/ChipDeEstado'
import { useCasoAbierto } from '../ficha/useCasoAbierto'
import { OrdenDeTraslado } from '../impresiones/OrdenDeTraslado'
import { EmitirTrasladoDialog } from './EmitirTrasladoDialog'
import { useEmiteTraslados, useMueveVehiculos } from './permisosDeTraslados'
import { TramosDelTraslado } from './TramosDelTraslado'
import { useNombreDelLugar } from './useTraslados'

const ABIERTOS = ['pedido', 'en_curso']

/** Los traslados del caso: dónde está el vehículo, desde cuándo, y cada orden con sus tramos. */
export function TrasladosTab() {
  const caso = useCasoAbierto()
  const mueve = useMueveVehiculos()
  const emite = useEmiteTraslados()
  const nombre = useNombreDelLugar()
  const [emitiendo, setEmitiendo] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const sinOrdenAbierta = caso.traslados.every(({ estado }) => !ABIERTOS.includes(estado.valor))

  return (
    <div className="screen__main">
      <DondeEsta posicion={caso.posicion} />
      <FormMessage tone="success" message={aviso} />
      {emite && caso.estado.valor === 'activo' && sinOrdenAbierta ? (
        <div className="screen__actions">
          <Button
            className="button--primary"
            onClick={() => {
              setAviso(null)
              setEmitiendo(true)
            }}
          >
            Emitir una orden de traslado
          </Button>
        </div>
      ) : null}
      {caso.traslados.length === 0 ? (
        <EmptyState title="Todavía no se pidió ningún traslado" />
      ) : (
        caso.traslados.map((traslado) => (
          <section
            key={traslado.uuid}
            className="casos-parte"
            aria-labelledby={`orden-${traslado.uuid}`}
          >
            <header className="casos-orden">
              <h2 id={`orden-${traslado.uuid}`} className="casos-subtitulo">
                Orden de traslado {traslado.numero_orden}
              </h2>
              <ChipDeEstado estado={traslado.estado} />
              <span>{fecha(traslado.emitida_at)}</span>
              <ImprimirButton
                label="Imprimir la orden de traslado"
                hoja={<OrdenDeTraslado caso={caso} traslado={traslado} nombreDelLugar={nombre} />}
              />
            </header>
            <TramosDelTraslado traslado={traslado} mueve={mueve} onDone={setAviso} />
          </section>
        ))
      )}
      {emitiendo ? (
        <EmitirTrasladoDialog
          caso={caso.uuid}
          posicion={caso.posicion}
          onClose={() => {
            setEmitiendo(false)
          }}
          onDone={(mensaje) => {
            setEmitiendo(false)
            setAviso(mensaje)
          }}
        />
      ) : null}
    </div>
  )
}

function DondeEsta({ posicion }: { posicion: Posicion | null }) {
  const nombre = useNombreDelLugar()
  if (posicion === null) return <p>Todavía no se sabe dónde está: no tiene traslados.</p>
  const desde = posicion.desde === null ? '' : `, desde ${cuando(posicion.desde)}`
  return (
    <p>
      {posicion.en_viaje
        ? `Está viajando de ${nombre(posicion.origen)} a ${nombre(posicion.destino)}${desde}.`
        : `Está parado en ${nombre(posicion.ubicacion)}${desde}.`}
    </p>
  )
}
