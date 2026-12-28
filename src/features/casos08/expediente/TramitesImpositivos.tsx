import { fecha } from '@/shared/format/fecha'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import type { TramiteImpositivo } from '../api/casos08Api'
import type { Carga } from '../componentes/RegistrarDialog'
import { tramite } from '../componentes/cargas'
import { Comprobante } from '../componentes/Comprobante'
import { Parte } from '../componentes/Parte'

const COLUMNAS: readonly Column<TramiteImpositivo>[] = [
  {
    header: 'Trámite',
    cell: ({ tipo, momento, radicacion_anterior, radicacion_nueva }) => (
      <>
        {tipo.etiqueta}
        <span className="data-table__muted">
          {momento.etiqueta}: {radicacion_anterior ?? '—'} → {radicacion_nueva ?? '—'}
        </span>
      </>
    ),
  },
  { header: 'Ente', cell: ({ ente }) => ente ?? '—' },
  {
    header: 'Hecho',
    cell: (hecho) =>
      hecho.fecha === null ? <Chip tone="warning">Sin hacer</Chip> : fecha(hecho.fecha),
  },
  {
    header: 'Comprobante',
    cell: ({ comprobante, tipo }) => <Comprobante url={comprobante} de={tipo.etiqueta} />,
  },
]

interface TramitesImpositivosProps {
  tramites: readonly TramiteImpositivo[]
  cargar: ((carga: Carga) => void) | null
}

/** Los propone el sistema al comparar la radicación anterior con la nueva. */
export function TramitesImpositivos({ tramites, cargar }: TramitesImpositivosProps) {
  const conAccion: Column<TramiteImpositivo> = {
    header: 'Cambios',
    cell: (uno) =>
      uno.pendiente ? (
        <Button
          aria-label={`Registrar: ${uno.tipo.etiqueta}, ${uno.momento.etiqueta.toLowerCase()}`}
          onClick={() => {
            cargar?.(tramite(uno))
          }}
        >
          Registrar
        </Button>
      ) : null,
  }
  return (
    <Parte titulo="Trámites impositivos">
      {tramites.length === 0 ? (
        <p>Aparecen solos al registrar una transferencia.</p>
      ) : (
        <DataTable
          label="Trámites impositivos"
          columns={cargar === null ? COLUMNAS : [...COLUMNAS, conAccion]}
          rows={tramites}
          rowKey={({ uuid }) => uuid}
        />
      )}
    </Parte>
  )
}
