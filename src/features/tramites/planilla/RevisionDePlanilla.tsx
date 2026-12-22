import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SideFilter } from '@/shared/ui/SideFilter'
import { urlDelArchivo } from '../api/comunes'
import { cargarPlanilla, type Planilla, type Renglon } from '../api/planillasApi'
import { mensajeDeError } from '../components/mensajeDeError'
import { PreguntaDelServidor } from '../components/PreguntaDelServidor'
import { AvisosDeLaPlanilla } from './AvisosDeLaPlanilla'
import { ElegirPiezaDialog } from './ElegirPiezaDialog'
import { RenglonesTabla } from './RenglonesTabla'
import { useCambiarPlanilla } from './usePlanillas'

interface RevisionDePlanillaProps {
  planilla: Planilla
  onHecho: (mensaje: string | null) => void
}

const TODOS = 'todos'

/** Antes de confirmar, así queda cargado: lo listo, lo que hay que revisar y lo que tiene un error. */
export function RevisionDePlanilla({ planilla, onHecho }: RevisionDePlanillaProps) {
  const importa = useCan('tramites.importar')
  const { totales, renglones } = planilla
  const [grupo, setGrupo] = useState(TODOS)
  const [eligiendo, setEligiendo] = useState<Renglon | null>(null)
  const cargar = useCambiarPlanilla((confirmar: boolean) =>
    cargarPlanilla(planilla.uuid, confirmar),
  )
  const confirmarCarga = (confirmar: boolean) => {
    onHecho(null)
    cargar.mutate(confirmar, {
      onSuccess: ({ message }) => {
        onHecho(message)
      },
    })
  }
  const aplicada = planilla.estado === 'aplicada'
  const porCargar =
    totales.listos - renglones.filter((r) => r.cargado && r.grupo === 'listo').length
  const visibles = grupo === TODOS ? renglones : renglones.filter((r) => r.grupo === grupo)

  return (
    <>
      <AvisosDeLaPlanilla planilla={planilla} />
      <div className="tramite-acciones">
        {aplicada || !importa ? null : (
          <Button
            className="button--primary"
            disabled={cargar.isPending || !planilla.se_puede_cargar}
            onClick={() => {
              confirmarCarga(false)
            }}
          >
            {cargar.isPending ? 'Cargando…' : `Confirmar y asignar ${porCargar} obleas`}
          </Button>
        )}
        <a
          className="button-link"
          href={urlDelArchivo(planilla.archivo_uuid)}
          target="_blank"
          rel="noreferrer"
        >
          Imprimir la planilla de individualización
        </a>
      </div>
      {planilla.se_puede_cargar ? null : (
        <FormMessage
          tone="info"
          message="Primero registrá el envío al ente en el trámite: la planilla es su respuesta."
        />
      )}
      <FormMessage message={mensajeDeError(cargar.error)} />
      <PreguntaDelServidor
        error={cargar.error}
        pending={cargar.isPending}
        onClose={cargar.reset}
        onConfirm={() => {
          confirmarCarga(true)
        }}
      />
      <SideFilter
        title="Qué renglones mirar"
        value={grupo}
        onChange={setGrupo}
        options={[
          { value: TODOS, label: 'Todos', count: renglones.length },
          { value: 'listo', label: 'Listos', count: totales.listos },
          { value: 'a_revisar', label: 'A revisar', count: totales.a_revisar },
          { value: 'con_error', label: 'Con error', count: totales.con_error },
        ]}
      />
      <RenglonesTabla renglones={visibles} onElegirPieza={importa ? setEligiendo : null} />
      {eligiendo === null ? null : (
        <ElegirPiezaDialog
          planilla={planilla}
          renglon={eligiendo}
          onClose={() => {
            setEligiendo(null)
          }}
          onHecho={(mensaje) => {
            setEligiendo(null)
            onHecho(mensaje)
          }}
        />
      )}
    </>
  )
}
