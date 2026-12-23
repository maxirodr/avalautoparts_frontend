import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { pesos } from '@/shared/format/dinero'
import { fecha } from '@/shared/format/fecha'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import { NoPermissionState } from '@/shared/ui/states/NoPermissionState'
import { plataDe } from '../api/pagosApi'
import { ChipDeEstado } from '../componentes/ChipDeEstado'
import { Datos } from '../componentes/Datos'
import { useCasoAbierto } from '../ficha/useCasoAbierto'
import { CostoDialog } from './CostoDialog'
import { FacturaDialog } from './FacturaDialog'
import { FacturasDelCaso } from './FacturasDelCaso'
import { GastoDialog } from './GastoDialog'
import { GastosDelCaso } from './GastosDelCaso'

const FACTURA_DEL_PROVEEDOR = 'factura_proveedor'

/** La cotización del día no se marca; la de otro día o la cargada a mano, sí. */
const MARCA_DEL_ORIGEN: Partial<Record<string, string>> = {
  dia_habil_anterior: ' (del último día hábil anterior)',
  manual: ' (cargada a mano)',
}

/** La plata del vehículo: costo, estado de pago, facturas, gastos y lo invertido en total. */
export function PagosTab() {
  const caso = useCasoAbierto()
  const carga = useCan('casos.pagos')
  const [abierto, setAbierto] = useState<'costo' | 'gasto' | 'factura' | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const plata = plataDe(caso)
  if (plata === null) return <NoPermissionState />
  const conAlta = caso.rp !== null
  // Lo decide el servidor: un 04C sin costo, por ejemplo, no la exige.
  const faltaLaFactura = caso.documentos_faltantes.some(
    ({ codigo }) => codigo === FACTURA_DEL_PROVEEDOR,
  )

  const boton = (texto: string, cual: 'costo' | 'gasto' | 'factura', principal = false) => (
    <Button
      {...(principal ? { className: 'button--primary' } : {})}
      onClick={() => {
        setAviso(null)
        setAbierto(cual)
      }}
    >
      {texto}
    </Button>
  )
  const cerrar = () => {
    setAbierto(null)
  }
  const terminar = (mensaje: string) => {
    setAbierto(null)
    setAviso(mensaje)
  }

  return (
    <div className="screen__main">
      <FormMessage tone="success" message={aviso} />
      {faltaLaFactura ? (
        <section className="casos-falta" aria-label="Falta la factura">
          <p>
            <strong>Falta la factura del proveedor.</strong> Mientras no esté cargada, el caso no se
            puede cerrar ni entra en el libro de compras.
          </p>
        </section>
      ) : null}
      <Datos
        items={[
          ['Costo de la unidad', plata.costo === null ? null : pesos(plata.costo)],
          ...(plata.costo_usd === null
            ? []
            : ([
                ['Costo en dólares', pesos(plata.costo_usd).replace('$', 'US$')],
                [
                  'Cotización',
                  plata.cotizacion === null
                    ? 'Sin cotización: el costo en pesos queda pendiente'
                    : `${plata.cotizacion.promedio.replace('.', ',')} del ${fecha(plata.cotizacion.fecha)}${MARCA_DEL_ORIGEN[plata.cotizacion.origen ?? ''] ?? ''}`,
                ],
              ] as const)),
          ['Estado de pago', <ChipDeEstado key="estado" estado={plata.estado_pago} />],
          ['Fecha del pago', plata.fecha_pago === null ? null : fecha(plata.fecha_pago)],
          ['Gastos y traslados', pesos(plata.gastos_total)],
          [
            'Total invertido en este vehículo',
            <strong key="total">{pesos((plata.costo ?? 0) + plata.gastos_total)}</strong>,
          ],
        ]}
      />
      {plata.cotizacion_pendiente ? (
        <Chip tone="warning">Falta la cotización del dólar</Chip>
      ) : null}
      {carga && conAlta ? (
        <div className="screen__actions">
          {boton('Cargar la factura del proveedor', 'factura', true)}
          {boton('Cargar el costo', 'costo')}
          {boton('Registrar un gasto', 'gasto')}
        </div>
      ) : null}
      <FacturasDelCaso facturas={plata.facturas} />
      <GastosDelCaso caso={caso.uuid} gastos={plata.gastos} quita={carga} onDone={setAviso} />
      {abierto === 'costo' ? (
        <CostoDialog caso={caso.uuid} plata={plata} onClose={cerrar} onDone={terminar} />
      ) : null}
      {abierto === 'gasto' ? (
        <GastoDialog caso={caso.uuid} onClose={cerrar} onDone={terminar} />
      ) : null}
      {abierto === 'factura' ? (
        <FacturaDialog
          factura={null}
          desde={{
            compania: caso.compania?.uuid ?? '',
            vehiculo: { uuid: caso.uuid, rp: caso.rp, dominio: caso.vehiculo?.dominio ?? null },
          }}
          onClose={cerrar}
          onDone={terminar}
        />
      ) : null}
    </div>
  )
}
