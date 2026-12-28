import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { CambiarParametroDialog } from './CambiarParametroDialog'
import { fetchParametros, type Parametro } from './parametrosApi'
import { parametrosKey } from './parametrosKey'
import { seEdita, valorEnPalabras } from './valorDelParametro'

/** Los nombres de cada parte del sistema, en el orden en que se usan. */
const PARTES: readonly (readonly [string, string])[] = [
  ['casos', 'Casos'],
  ['casos08', 'Circuito del 08'],
  ['tramites', 'Trámites y obleas'],
  ['predio', 'Predio'],
  ['stock', 'Piezas'],
  ['ordenes', 'Órdenes de trabajo'],
  ['ventas', 'Ventas'],
  ['facturacion', 'Facturación'],
  ['posventa', 'Garantías y devoluciones'],
  ['identidad', 'Ingreso al sistema'],
]
const CONOCIDAS = PARTES.map(([modulo]) => modulo)

const COLUMNAS: readonly Column<Parametro>[] = [
  { header: 'Qué define', cell: ({ descripcion }) => descripcion },
  {
    header: 'Valor',
    cell: (parametro) =>
      valorEnPalabras(parametro) ?? (
        <>
          <Chip tone="warning">Sin definir</Chip>
          <span className="data-table__muted">{parametro.mientras_sin_definir}</span>
        </>
      ),
  },
]

/** Los plazos, topes e importes que define la empresa. Lo que falta cargar se ve, con lo que deja apagado. */
export function ParametrosPage() {
  const parametros = useQuery({
    queryKey: parametrosKey,
    queryFn: async () => (await fetchParametros()).data,
  })
  const edita = useCan('parametros.editar')
  const [cambiando, setCambiando] = useState<Parametro | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  if (parametros.isPending) return <LoadingState label="Cargando los parámetros…" />
  if (parametros.isError) {
    return <QueryProblem error={parametros.error} onRetry={() => void parametros.refetch()} />
  }
  const { data } = parametros
  const sinDefinir = data.filter(({ valor }) => valor === null).length
  const grupos = [
    ...PARTES.map(([modulo, titulo]) => ({
      titulo,
      filas: data.filter((parametro) => parametro.modulo === modulo),
    })),
    { titulo: 'Otros', filas: data.filter(({ modulo }) => !CONOCIDAS.includes(modulo)) },
  ].filter(({ filas }) => filas.length > 0)
  // Solo lectura los mira: sin la columna de cambios.
  const columnas: readonly Column<Parametro>[] = !edita
    ? COLUMNAS
    : [
        ...COLUMNAS,
        {
          header: 'Cambios',
          cell: (parametro) =>
            seEdita(parametro) ? (
              <Button
                aria-label={`Cambiar: ${parametro.descripcion}`}
                onClick={() => {
                  setAviso(null)
                  setCambiando(parametro)
                }}
              >
                {parametro.valor === null ? 'Definir' : 'Cambiar'}
              </Button>
            ) : null,
        },
      ]

  return (
    <Screen
      title="Parámetros"
      lead={
        sinDefinir === 0
          ? 'Los plazos, topes e importes que usa el sistema'
          : `Los plazos, topes e importes que usa el sistema. Sin definir: ${sinDefinir}`
      }
      foot="Un valor nuevo rige desde que se guarda. Queda el historial de cada cambio."
    >
      <FormMessage tone="success" message={aviso} />
      {data.length === 0 ? <EmptyState title="No hay parámetros para configurar" /> : null}
      {grupos.map(({ titulo, filas }) => (
        <section key={titulo} aria-label={titulo}>
          <h2>{titulo}</h2>
          <DataTable label={titulo} columns={columnas} rows={filas} rowKey={({ clave }) => clave} />
        </section>
      ))}
      {cambiando === null ? null : (
        <CambiarParametroDialog
          parametro={cambiando}
          onClose={() => {
            setCambiando(null)
          }}
          onDone={(mensaje) => {
            setCambiando(null)
            setAviso(mensaje)
          }}
        />
      )}
    </Screen>
  )
}
