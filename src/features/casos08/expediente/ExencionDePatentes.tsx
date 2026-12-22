import { useState } from 'react'
import { Datos } from '@/features/casos/componentes/Datos'
import { fecha } from '@/shared/format/fecha'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import type { Exencion } from '../api/casos08Api'
import type { Carga } from '../componentes/RegistrarDialog'
import { pasoDeExencion } from '../componentes/cargas'
import { Comprobante } from '../componentes/Comprobante'
import { Parte } from '../componentes/Parte'
import { ControlDeCuotasDialog } from './ControlDeCuotasDialog'
import { enCuotas } from './enCuotas'

interface ExencionDePatentesProps {
  caso: string
  exencion: Exencion | null
  cargar: ((carga: Carga) => void) | null
  onDone: (mensaje: string) => void
}

/** Cada paso con el correo del ente, y el control de que el beneficio haya entrado de verdad. */
export function ExencionDePatentes({ caso, exencion, cargar, onDone }: ExencionDePatentesProps) {
  const [controlando, setControlando] = useState(false)
  if (exencion === null) return null
  const { estado, pasos, cuotas, suma_centesimas, avisa_hasta_centesimas, cierra } = exencion
  return (
    <Parte
      titulo="Exención de patentes"
      acciones={
        cargar === null ? null : (
          <>
            {estado.valor === 'resuelta' ? null : (
              <Button
                onClick={() => {
                  cargar(pasoDeExencion())
                }}
              >
                Registrar un paso
              </Button>
            )}
            <Button
              onClick={() => {
                setControlando(true)
              }}
            >
              Controlar las cuotas
            </Button>
          </>
        )
      }
    >
      <Datos
        items={[
          ['Cómo está', <Chip key="estado">{estado.etiqueta}</Chip>],
          ['Número de trámite', exencion.numero_tramite],
          [
            'Fecha estimada de respuesta',
            exencion.fecha_estimada === null ? null : fecha(exencion.fecha_estimada),
          ],
          ['Expediente', exencion.expediente],
          [
            'Cuotas exentas',
            cuotas.length === 0 ? 'Sin controlar' : enCuotas(suma_centesimas ?? 0),
          ],
          [
            'Avisa si suman hasta',
            avisa_hasta_centesimas === null
              ? 'Sin definir: no avisa'
              : enCuotas(avisa_hasta_centesimas),
          ],
        ]}
      />
      {cierra === false ? <Chip tone="danger">La exención no suma lo esperado</Chip> : null}
      <ul className="casos-lista">
        {pasos.map(({ paso, fecha: cuando, correo }) => (
          <li key={`${paso.valor}-${cuando}`}>
            {fecha(cuando)} · {paso.etiqueta} · <Comprobante url={correo} de={paso.etiqueta} />
          </li>
        ))}
      </ul>
      {controlando ? (
        <ControlDeCuotasDialog
          caso={caso}
          exencion={exencion}
          onClose={() => {
            setControlando(false)
          }}
          onDone={(mensaje) => {
            setControlando(false)
            onDone(mensaje)
          }}
        />
      ) : null}
    </Parte>
  )
}
