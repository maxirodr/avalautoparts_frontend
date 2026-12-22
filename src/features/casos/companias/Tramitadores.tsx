import { useState } from 'react'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import type { Compania, Tramitador } from '../api/companiasApi'
import { TramitadorDialog } from './TramitadorDialog'

/** Las personas de la compañía que llevan los casos. */
export function Tramitadores({ compania, edita }: { compania: Compania; edita: boolean }) {
  const [abierto, setAbierto] = useState<Tramitador | 'nuevo' | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const tramitadores = compania.tramitadores ?? []
  const abrir = (cual: Tramitador | 'nuevo') => () => {
    setAviso(null)
    setAbierto(cual)
  }
  const datos: readonly Column<Tramitador>[] = [
    { header: 'Tramitador', cell: ({ nombre }) => nombre },
    { header: 'Correo', cell: ({ email }) => email ?? 'Sin correo' },
    { header: 'Teléfono', cell: ({ telefono }) => telefono ?? '—' },
    {
      header: 'Estado',
      cell: ({ activo }) =>
        activo ? <Chip tone="success">En uso</Chip> : <Chip tone="muted">Dado de baja</Chip>,
    },
  ]
  const columnas: readonly Column<Tramitador>[] = !edita
    ? datos
    : [
        ...datos,
        {
          header: 'Cambios',
          cell: (tramitador) => (
            <Button aria-label={`Cambiar a ${tramitador.nombre}`} onClick={abrir(tramitador)}>
              Cambiar
            </Button>
          ),
        },
      ]

  return (
    <section className="casos-parte" aria-labelledby="tramitadores">
      <h2 id="tramitadores" className="casos-subtitulo">
        Tramitadores
      </h2>
      <FormMessage tone="success" message={aviso} />
      {tramitadores.length === 0 ? (
        <p>Todavía no tiene tramitadores cargados: no hay a quién avisarle.</p>
      ) : (
        <DataTable
          label="Tramitadores de la compañía"
          columns={columnas}
          rows={tramitadores}
          rowKey={({ uuid }) => uuid}
        />
      )}
      {edita ? (
        <div className="screen__actions">
          <Button onClick={abrir('nuevo')}>Sumar un tramitador</Button>
        </div>
      ) : null}
      {abierto === null ? null : (
        <TramitadorDialog
          compania={compania.uuid}
          tramitador={abierto === 'nuevo' ? null : abierto}
          onClose={() => {
            setAbierto(null)
          }}
          onDone={(mensaje) => {
            setAbierto(null)
            setAviso(mensaje)
          }}
        />
      )}
    </section>
  )
}
