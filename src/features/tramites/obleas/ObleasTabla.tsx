import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { NOMBRE_DEL_TIPO, type Oblea } from '../api/obleasApi'
import { rpDe } from '../components/textosDelTramite'
import { palabraDelEstado, sePuedeDenunciar, sePuedePerder } from './estadosDeOblea'

interface ObleasTablaProps {
  obleas: readonly Oblea[]
  onPerdida: ((oblea: Oblea) => void) | null
  onDenuncia: ((oblea: Oblea) => void) | null
}

export function ObleasTabla({ obleas, onPerdida, onDenuncia }: ObleasTablaProps) {
  const columnas: Column<Oblea>[] = [
    { header: 'Número', cell: ({ numero }) => <span className="oblea-numero">{numero}</span> },
    { header: 'Tipo', cell: ({ tipo }) => NOMBRE_DEL_TIPO[tipo] },
    {
      header: 'Estado',
      cell: (oblea) => (
        <>
          {palabraDelEstado(oblea)}
          <span className="data-table__muted">{oblea.motivo}</span>
        </>
      ),
    },
    {
      header: 'En qué pieza',
      cell: ({ pieza, rp, dominio }) =>
        pieza === null ? (
          '—'
        ) : (
          <>
            {pieza}
            <span className="data-table__muted">
              {[rpDe(rp), dominio].filter(Boolean).join(' · ')}
            </span>
          </>
        ),
    },
  ]
  if (onPerdida !== null && onDenuncia !== null) {
    columnas.push({
      header: 'Registrar',
      cell: (oblea) => {
        if (sePuedePerder(oblea)) {
          return (
            <Button
              aria-label={`Perdida o dañada: ${oblea.numero}`}
              onClick={() => {
                onPerdida(oblea)
              }}
            >
              Perdida o dañada
            </Button>
          )
        }
        return sePuedeDenunciar(oblea) ? (
          <Button
            aria-label={`Adjuntar la denuncia: ${oblea.numero}`}
            onClick={() => {
              onDenuncia(oblea)
            }}
          >
            Adjuntar la denuncia
          </Button>
        ) : (
          '—'
        )
      },
    })
  }
  return (
    <DataTable
      label="Obleas por número"
      columns={columnas}
      rows={obleas}
      rowKey={({ uuid }) => uuid}
    />
  )
}
