import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { fecha } from '@/shared/format/fecha'
import { Button } from '@/shared/ui/Button'
import type { Tramite } from '../api/tramitesApi'
import { vencimiento } from '../components/textosDelTramite'
import { FechaFinDialog } from './FechaFinDialog'

interface DatosDelTramiteProps {
  tramite: Tramite
  onHecho: (mensaje: string | null) => void
}

const cuandoFue = (iso: string | null): string => (iso === null ? 'Todavía no' : fecha(iso))

/** Las fechas del trámite y la de fin, de la que corren los 365 días. */
export function DatosDelTramite({ tramite, onHecho }: DatosDelTramiteProps) {
  const gestiona = useCan('tramites.gestionar')
  const [cargando, setCargando] = useState(false)
  const { fecha_fin_tramite, dias_para_vencer } = tramite
  const alarma =
    tramite.estado === 'finalizado' || dias_para_vencer === null
      ? ''
      : vencimiento(dias_para_vencer)

  return (
    <section className="tramite-seccion" aria-label="Fechas del trámite">
      <dl className="tramite-cuentas">
        <Dato titulo="Documentación en Bahía Blanca">
          {cuandoFue(tramite.documentacion_en_bahia_at)}
        </Dato>
        <Dato titulo="Enviado al ente">{cuandoFue(tramite.enviado_at)}</Dato>
        <Dato titulo="Aprobado">{cuandoFue(tramite.finalizado_at)}</Dato>
        <Dato titulo="Fecha de fin de trámite" detalle={alarma}>
          {fecha_fin_tramite === null ? 'Sin cargar' : fecha(fecha_fin_tramite)}
        </Dato>
      </dl>
      {gestiona ? (
        <div className="tramite-acciones">
          <Button
            onClick={() => {
              setCargando(true)
            }}
          >
            {fecha_fin_tramite === null ? 'Cargar la fecha de fin' : 'Corregir la fecha de fin'}
          </Button>
        </div>
      ) : null}
      {cargando ? (
        <FechaFinDialog
          uuid={tramite.uuid}
          inicial={fecha_fin_tramite ?? ''}
          onClose={() => {
            setCargando(false)
          }}
          onHecho={(mensaje) => {
            setCargando(false)
            onHecho(mensaje)
          }}
        />
      ) : null}
    </section>
  )
}

function Dato(props: { titulo: string; detalle?: string; children: string }) {
  return (
    <div className="tramite-cuenta">
      <dt>{props.titulo}</dt>
      <dd>{props.children}</dd>
      {props.detalle === undefined || props.detalle === '' ? null : (
        <dd className="tramite-cuenta__detalle">{props.detalle}</dd>
      )}
    </div>
  )
}
