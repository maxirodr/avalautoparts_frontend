import { useEmiteTraslados } from './permisosDeTraslados'
import { useState } from 'react'
import { Link } from 'react-router'
import { cuando } from '@/shared/format/cuando'
import { pesos } from '@/shared/format/dinero'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { moverTramo, type Paso, type Tramo, type Traslado } from '../api/trasladosApi'
import { rutaDeBatea } from '../rutasDeCasos'
import { PasoDialog } from './PasoDialog'
import { TramoDialog } from './TramoDialog'
import { useNombreDelLugar } from './useTraslados'

interface TramosDelTrasladoProps {
  traslado: Traslado
  /** Quien organiza los movimientos; el resto solo mira. */
  mueve: boolean
  onDone: (mensaje: string) => void
}

type Abierto = { tramo: Tramo; que: Paso | 'corregir' } | 'nuevo' | null

/** El traslado, tramo por tramo: de dónde a dónde, quién lo lleva, cuándo y con qué costo. */
export function TramosDelTraslado({ traslado, mueve, onDone }: TramosDelTrasladoProps) {
  const emite = useEmiteTraslados()
  const [abierto, setAbierto] = useState<Abierto>(null)
  const nombre = useNombreDelLugar()
  const vigentes = traslado.tramos.filter(({ cancelado_at }) => cancelado_at === null)
  const ultimo = vigentes.at(-1)
  const esperaOtroTramo =
    traslado.estado.valor === 'en_curso' && ultimo !== undefined && ultimo.llegada_at !== null
  const cerrar = () => {
    setAbierto(null)
  }
  const terminar = (mensaje: string) => {
    setAbierto(null)
    onDone(mensaje)
  }

  return (
    <>
      <ol className="casos-tramos">
        {vigentes.map((tramo) => (
          <li key={tramo.uuid}>
            <div>
              <strong>
                {nombre(tramo.origen)} → {nombre(tramo.destino)}
              </strong>
              <p className="casos-tramos__detalle">{detalleDe(tramo)}</p>
              {tramo.batea === null ? null : (
                <Link to={rutaDeBatea(tramo.batea.uuid)}>
                  Viaja en la batea {tramo.batea.numero}
                </Link>
              )}
            </div>
            <EstadoDelTramo tramo={tramo} />
            {mueve && tramo.batea === null ? (
              <AccionesDelTramo
                tramo={tramo}
                onElegir={(que) => {
                  setAbierto({ tramo, que })
                }}
              />
            ) : null}
          </li>
        ))}
      </ol>
      {emite && esperaOtroTramo ? (
        <Button
          onClick={() => {
            setAbierto('nuevo')
          }}
        >
          Sumar un tramo
        </Button>
      ) : null}
      {abierto === 'nuevo' ? (
        <TramoDialog traslado={traslado} tramo={null} onClose={cerrar} onDone={terminar} />
      ) : null}
      {abierto === null || abierto === 'nuevo' ? null : abierto.que === 'corregir' ? (
        <TramoDialog traslado={traslado} tramo={abierto.tramo} onClose={cerrar} onDone={terminar} />
      ) : (
        <PasoDialog
          paso={abierto.que}
          que={`el tramo a ${nombre(abierto.tramo.destino)}`}
          mover={(paso, fecha) => moverTramo(abierto.tramo.uuid, paso, fecha)}
          onClose={cerrar}
          onDone={terminar}
        />
      )}
    </>
  )
}

function detalleDe({ grua_propia, transporte, chofer, costo, comentario }: Tramo): string {
  const lleva = grua_propia ? 'Grúa propia' : (transporte?.razon_social ?? 'Un tercero')
  const importe = costo === null || costo === undefined ? null : pesos(costo)
  return [lleva, chofer, importe, comentario].filter(Boolean).join(' · ')
}

function EstadoDelTramo({ tramo: { salida_at, llegada_at } }: { tramo: Tramo }) {
  if (llegada_at !== null) return <Chip tone="success">Llegó {cuando(llegada_at)}</Chip>
  if (salida_at !== null) return <Chip tone="info">Salió {cuando(salida_at)}</Chip>
  return <Chip tone="warning">Pedido</Chip>
}

interface AccionesDelTramoProps {
  tramo: Tramo
  onElegir: (que: Paso | 'corregir') => void
}

function AccionesDelTramo({ tramo: { salida_at, llegada_at }, onElegir }: AccionesDelTramoProps) {
  const emite = useEmiteTraslados()
  const boton = (texto: string, que: Paso | 'corregir') => (
    <Button
      onClick={() => {
        onElegir(que)
      }}
    >
      {texto}
    </Button>
  )
  return (
    <div className="screen__actions">
      {salida_at === null ? boton('Registrar la salida', 'salida') : null}
      {salida_at !== null && llegada_at === null ? boton('Registrar la llegada', 'llegada') : null}
      {emite ? boton('Corregir', 'corregir') : null}
      {emite && salida_at === null ? boton('Cancelar el tramo', 'cancelar') : null}
    </div>
  )
}
