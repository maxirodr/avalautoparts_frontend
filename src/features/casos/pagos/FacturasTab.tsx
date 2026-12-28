import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { pesos } from '@/shared/format/dinero'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { TextField } from '@/shared/ui/TextField'
import { useDebounced } from '@/shared/ui/useDebounced'
import type { Factura } from '../api/pagosApi'
import { COLUMNAS_DE_FACTURA } from './columnasDeFactura'
import { FacturaDialog } from './FacturaDialog'
import { nombreDeFactura } from './facturaForm'
import { OrdenDePagoDialog } from './OrdenDePagoDialog'
import { useFacturas } from './usePagos'

/** Las facturas de los proveedores; de acá se arma la orden de pago que cubre varias. */
export function FacturasTab() {
  const carga = useCan('casos.pagos')
  const [filtros, setFiltros] = useState({ impagas: true, page: 1 })
  const [texto, setTexto] = useState('')
  const [elegidas, setElegidas] = useState<readonly Factura[]>([])
  const [abierto, setAbierto] = useState<Factura | 'nueva' | 'orden' | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const buscar = useDebounced(texto.trim())
  const facturas = useFacturas({
    ...(filtros.impagas ? { impagas: 1 } : {}),
    buscar,
    page: filtros.page,
  })

  if (facturas.isPending) return <LoadingState label="Cargando las facturas…" />
  if (facturas.isError) {
    return <QueryProblem error={facturas.error} onRetry={() => void facturas.refetch()} />
  }
  const { items, lastPage } = facturas.data
  const abrir = (cual: Factura | 'nueva' | 'orden') => () => {
    setAviso(null)
    setAbierto(cual)
  }
  const cerrar = () => {
    setAbierto(null)
  }
  const terminar = (mensaje: string) => {
    setAbierto(null)
    setElegidas([])
    setAviso(mensaje)
  }
  const elegir = (factura: Factura, va: boolean) => {
    const otras = elegidas.filter(({ uuid }) => uuid !== factura.uuid)
    setElegidas(va ? [...otras, factura] : otras)
  }
  const conAcciones: readonly Column<Factura>[] = [
    { header: 'Vehículos', cell: (factura) => vehiculosDe(factura) },
    {
      header: 'Pagar',
      cell: (factura) =>
        factura.pagada ? null : (
          <label className="checkbox-field">
            <input
              type="checkbox"
              aria-label={`Pagar ${nombreDeFactura(factura.tipo_comprobante, factura.numero)}`}
              checked={elegidas.some(({ uuid }) => uuid === factura.uuid)}
              onChange={(event) => {
                elegir(factura, event.target.checked)
              }}
            />
          </label>
        ),
    },
    {
      header: 'Cambios',
      cell: (factura) => (
        <Button
          aria-label={`Corregir ${nombreDeFactura(factura.tipo_comprobante, factura.numero)}`}
          onClick={abrir(factura)}
        >
          Corregir
        </Button>
      ),
    },
  ]
  const total = elegidas.reduce((suma, { saldo }) => suma + saldo, 0)

  return (
    <>
      <FormMessage tone="success" message={aviso} />
      <div className="screen__filters">
        <TextField
          label="Buscar por número de factura"
          type="search"
          maxLength={20}
          value={texto}
          onChange={(event) => {
            setTexto(event.target.value)
            setFiltros({ ...filtros, page: 1 })
          }}
        />
        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={filtros.impagas}
            onChange={(event) => {
              setFiltros({ impagas: event.target.checked, page: 1 })
            }}
          />
          Solo las que faltan pagar
        </label>
      </div>
      {carga ? (
        <div className="screen__actions">
          <Button onClick={abrir('nueva')}>Cargar una factura</Button>
          {elegidas.length === 0 ? null : (
            <Button className="button--primary" onClick={abrir('orden')}>
              Armar la orden de pago · {pesos(total)}
            </Button>
          )}
        </div>
      ) : null}
      {items.length === 0 ? (
        <EmptyState
          title={filtros.impagas ? 'No hay facturas sin pagar' : 'No hay facturas con esa búsqueda'}
        />
      ) : (
        <DataTable
          label="Facturas de los proveedores"
          columns={carga ? [...COLUMNAS_DE_FACTURA, ...conAcciones] : COLUMNAS_DE_FACTURA}
          rows={items}
          rowKey={({ uuid }) => uuid}
        />
      )}
      <Pagination
        page={filtros.page}
        lastPage={lastPage}
        onChange={(page) => {
          setFiltros({ ...filtros, page })
        }}
      />
      {abierto === 'orden' ? (
        <OrdenDePagoDialog facturas={elegidas} onClose={cerrar} onDone={terminar} />
      ) : null}
      {abierto === null || abierto === 'orden' ? null : (
        <FacturaDialog
          factura={abierto === 'nueva' ? null : abierto}
          onClose={cerrar}
          onDone={terminar}
        />
      )}
    </>
  )
}

function vehiculosDe({ vehiculos, sin_detalle }: Factura): string {
  if (vehiculos.length === 0) return sin_detalle ? 'Vehículos varios' : '—'
  return vehiculos.map(({ rp, dominio }) => `RP ${rp ?? '—'} ${dominio ?? ''}`.trim()).join(', ')
}
