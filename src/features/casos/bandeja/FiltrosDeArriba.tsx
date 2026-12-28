import { SelectField } from '@/shared/ui/SelectField'
import type { FiltrosDeCasos } from '../api/casosApi'
import { deOpciones } from '../componentes/opcionesDeLista'
import { useOpcionesDeCasos } from '../useCasos'

interface FiltrosDeArribaProps {
  filtros: FiltrosDeCasos
  /** El estado de pago y la factura son parte del costo: solo para quien lo ve. */
  conPago: boolean
  onFiltrar: (cambios: Partial<Record<'tipo_caso' | 'estado_pago' | 'sin_factura', string>>) => void
}

export function FiltrosDeArriba({ filtros, conPago, onFiltrar }: FiltrosDeArribaProps) {
  const { data } = useOpcionesDeCasos()
  return (
    <div className="screen__filters">
      <SelectField
        label="Tipo de caso"
        placeholder="Todos"
        options={deOpciones(data?.tipos_caso)}
        value={filtros.tipo_caso}
        onChange={(event) => {
          onFiltrar({ tipo_caso: event.target.value })
        }}
      />
      {conPago ? (
        <>
          <SelectField
            label="Estado de pago"
            placeholder="Todos"
            options={deOpciones(data?.estados_pago)}
            value={filtros.estado_pago}
            onChange={(event) => {
              onFiltrar({ estado_pago: event.target.value })
            }}
          />
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={filtros.sin_factura === '1'}
              onChange={(event) => {
                onFiltrar({ sin_factura: event.target.checked ? '1' : '' })
              }}
            />
            Sin factura del proveedor
          </label>
        </>
      ) : null}
    </div>
  )
}
