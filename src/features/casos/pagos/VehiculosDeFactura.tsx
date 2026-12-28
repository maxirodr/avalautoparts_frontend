import { useState } from 'react'
import { useFieldArray, useFormContext } from 'react-hook-form'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { useDebounced } from '@/shared/ui/useDebounced'
import { useBuscarCasos } from '../useCasos'
import { vehiculoDeFactura, type FacturaDelForm } from './facturaForm'

/** Los vehículos que cubre la factura: se buscan, y a cada uno se le puede asignar su parte. */
export function VehiculosDeFactura() {
  const { control, register, formState } = useFormContext<FacturaDelForm>()
  const { fields, append, remove } = useFieldArray({ control, name: 'casos' })
  const [texto, setTexto] = useState('')
  const buscar = useDebounced(texto.trim())
  const encontrados = useBuscarCasos(buscar)
  const elegidos = new Set(fields.map(({ caso }) => caso))
  const paraSumar = (encontrados.data ?? []).filter(
    ({ uuid, rp }) => rp !== null && !elegidos.has(uuid),
  )

  return (
    <fieldset className="casos-vehiculos-factura">
      <legend>Vehículos que cubre</legend>
      {fields.map((vehiculo, i) => (
        <div key={vehiculo.id} className="casos-vehiculos-factura__renglon">
          <TextField
            label={`Importe de ${vehiculo.nombre} (opcional)`}
            inputMode="decimal"
            error={formState.errors.casos?.[i]?.importe?.message}
            {...register(`casos.${i}.importe`)}
          />
          <Button
            aria-label={`Sacar ${vehiculo.nombre}`}
            onClick={() => {
              remove(i)
            }}
          >
            Sacar
          </Button>
        </div>
      ))}
      <TextField
        label="Sumar un vehículo: RP, dominio o siniestro"
        type="search"
        value={texto}
        onChange={(event) => {
          setTexto(event.target.value)
        }}
      />
      <FormMessage message={encontrados.error?.message} />
      {buscar !== '' && encontrados.isSuccess && paraSumar.length === 0 ? (
        <p>No hay otro vehículo con esa búsqueda.</p>
      ) : null}
      <div className="screen__actions">
        {paraSumar.map((caso) => {
          const vehiculo = vehiculoDeFactura({
            uuid: caso.uuid,
            rp: caso.rp,
            dominio: caso.vehiculo.dominio,
          })
          return (
            <Button
              key={caso.uuid}
              onClick={() => {
                append(vehiculo)
                setTexto('')
              }}
            >
              Sumar {vehiculo.nombre}
            </Button>
          )
        })}
      </div>
    </fieldset>
  )
}
