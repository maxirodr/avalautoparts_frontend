import { useState } from 'react'
import { fecha } from '@/shared/format/fecha'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { subirListadoDelDia, type ResultadoDelListado } from '../api/bandejaApi'
import { SubirArchivoDialog } from '../components/SubirArchivoDialog'
import { useCambiarYRefrescar } from '../hooks/useTramites'

type Renglon = ResultadoDelListado['renglones'][number]

function quePaso({ resultado, fecha_cargada }: Renglon): string {
  switch (resultado) {
    case 'cargada':
      return 'Cargada, con su alarma'
    case 'ya_estaba':
      return 'Ya estaba cargada'
    case 'otra_fecha':
      return `Ya tenía otra fecha${fecha_cargada === null ? '' : ` (${fecha(fecha_cargada)})`}: no se cambió`
    case 'sin_tramite':
      return 'No hay un trámite de ese dominio'
    case 'varios_tramites':
      return 'Hay más de un trámite de ese dominio: cargala en el suyo'
    case 'sin_fecha':
      return 'No se pudo leer la fecha'
    case 'fecha_futura':
      return 'La fecha todavía no llegó'
    default:
      return 'No se cargó'
  }
}

const COLUMNAS: readonly Column<Renglon>[] = [
  { header: 'Dominio', cell: ({ dominio }) => dominio ?? 'Sin dominio' },
  { header: 'Fecha', cell: ({ fecha: dia }) => (dia === null ? '—' : fecha(dia)) },
  { header: 'Qué pasó', cell: quePaso },
]

/** El listado del día (§6.3): se sube una vez y de ahí salen las fechas de fin y sus alarmas. */
export function ListadoDelDiaDialog({ onClose }: { onClose: () => void }) {
  const [mensaje, setMensaje] = useState<string | null>(null)
  const subir = useCambiarYRefrescar(subirListadoDelDia)

  if (subir.data === undefined) {
    return (
      <SubirArchivoDialog
        title="Subir el listado del día"
        description="Las bajas concluidas, en una planilla de Excel o un CSV con el dominio y la fecha de fin de trámite."
        accept=".xlsx,.csv"
        pending={subir.isPending}
        onClose={onClose}
        onSubir={(archivo, alFallar) => {
          subir.mutate(archivo, {
            onSuccess: ({ message }) => {
              setMensaje(message)
            },
            onError: alFallar,
          })
        }}
      />
    )
  }
  return (
    <Dialog title="Listado del día" closeLabel="Cerrar" onClose={onClose}>
      <FormMessage tone="success" message={mensaje} />
      <DataTable
        label="Resultado del listado"
        columns={COLUMNAS}
        rows={subir.data.data.renglones}
        rowKey={({ fila }) => fila}
      />
    </Dialog>
  )
}
