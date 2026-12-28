import { useState } from 'react'
import { useController, useFormContext, useWatch } from 'react-hook-form'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { usePiezasDelCatalogo } from '../useCasos'
import type { CasoDelAlta } from './casoFormSchema'

const NO = ''
const RECUPERABLE = 'recuperable'
const PARA_STOCK = 'stock'
const QUE_SE_HACE = [
  { value: NO, label: 'No se pide' },
  { value: RECUPERABLE, label: 'Recuperable' },
  { value: PARA_STOCK, label: 'No recuperable, igual se guarda' },
]

/** Qué piezas se esperan del vehículo: las recuperables y las que igual conviene stockear. */
export function PiezasPedidasFields() {
  const { control } = useFormContext<CasoDelAlta>()
  const tipoVehiculo = useWatch({ control, name: 'vehiculo.tipo_vehiculo' })
  const { field } = useController({ control, name: 'piezas_pedidas' })
  const [buscar, setBuscar] = useState('')
  const piezas = usePiezasDelCatalogo(tipoVehiculo)
  const buscado = buscar.trim().toLowerCase()
  const visibles = (piezas.data ?? []).filter(({ codigo, descripcion }) =>
    `${codigo ?? ''} ${descripcion}`.toLowerCase().includes(buscado),
  )
  const elegido = (uuid: string) => {
    const pedida = field.value.find(({ pieza }) => pieza === uuid)
    if (pedida === undefined) return NO
    return pedida.recuperable ? RECUPERABLE : PARA_STOCK
  }
  const elegir = (uuid: string, valor: string) => {
    const otras = field.value.filter(({ pieza }) => pieza !== uuid)
    field.onChange(
      valor === NO ? otras : [...otras, { pieza: uuid, recuperable: valor === RECUPERABLE }],
    )
  }

  return (
    <details className="casos-piezas">
      <summary>Piezas que se esperan ({field.value.length} elegidas)</summary>
      {tipoVehiculo === '' ? (
        <p>Elegí si es auto, camioneta o camión: de eso depende qué piezas le corresponden.</p>
      ) : (
        <>
          <FormMessage message={piezas.error?.message} />
          {piezas.data?.length === 0 ? (
            <p>Todavía no hay ninguna pieza activada en el catálogo para este tipo de vehículo.</p>
          ) : null}
          <TextField
            label="Buscar una pieza por código o nombre"
            type="search"
            value={buscar}
            onChange={(event) => {
              setBuscar(event.target.value)
            }}
          />
          <ul className="casos-piezas__lista">
            {visibles.map(({ pieza_uuid, codigo, descripcion }) => (
              <li key={pieza_uuid}>
                <SelectField
                  label={codigo === null ? descripcion : `${codigo} · ${descripcion}`}
                  options={QUE_SE_HACE}
                  value={elegido(pieza_uuid)}
                  onChange={(event) => {
                    elegir(pieza_uuid, event.target.value)
                  }}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </details>
  )
}
