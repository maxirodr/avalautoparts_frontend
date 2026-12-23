import { useCan } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { TextField } from '@/shared/ui/TextField'
import type { CargaDeRecepcion } from '../recepcion/cargaDeRecepcion'
import { BuscarVehiculo } from './BuscarVehiculo'
import { Diferencias } from './Diferencias'
import { ElegirSector } from './ElegirSector'
import { Veredicto } from './Veredicto'

const LARGO_DOMINIO = 10

export interface PasoProps {
  carga: CargaDeRecepcion
  cambiar: (cambios: Partial<CargaDeRecepcion>) => void
}

/** Paso 1: qué vehículo es, dónde queda y qué le falta o trae roto. */
export function PasoVehiculo({ carga, cambiar }: PasoProps) {
  const puedeRecibir = useCan('predio.recibir')
  const { vehiculo, porIdentificar } = carga
  if (vehiculo === null && !porIdentificar) {
    return (
      <BuscarVehiculo
        soloMirar={!puedeRecibir}
        onElegir={(elegido) => {
          cambiar({ vehiculo: elegido })
        }}
        onRegistrarIgual={(buscado) => {
          cambiar({ porIdentificar: true, dominio: buscado.slice(0, LARGO_DOMINIO) })
        }}
      />
    )
  }

  if (!puedeRecibir) {
    return vehiculo === null ? null : (
      <>
        <Veredicto vehiculo={vehiculo} />
        <Diferencias vehiculo={vehiculo} marcas={{}} onCambiar={() => undefined} soloMirar />
      </>
    )
  }

  return (
    <>
      {vehiculo === null ? (
        <section className="recepcion__bloque">
          <p className="por-identificar">
            <strong>Por identificar.</strong> Se registra igual y le avisamos a administración para
            que lo complete.
          </p>
          <TextField
            label="Patente, si se ve"
            className="recepcion__patente"
            maxLength={LARGO_DOMINIO}
            autoCapitalize="characters"
            autoComplete="off"
            value={carga.dominio}
            onChange={(event) => {
              cambiar({ dominio: event.target.value.toUpperCase() })
            }}
          />
        </section>
      ) : (
        <Veredicto vehiculo={vehiculo} />
      )}
      <ElegirSector
        elegido={carga.sector?.uuid ?? null}
        onElegir={(sector) => {
          cambiar({ sector })
        }}
      />
      {vehiculo === null ? null : (
        <Diferencias
          vehiculo={vehiculo}
          marcas={carga.marcas}
          onCambiar={(marcas) => {
            cambiar({ marcas })
          }}
        />
      )}
      {carga.sector === null ? (
        <p className="recepcion__ayuda">Para seguir, elegí dónde queda.</p>
      ) : null}
      <Button
        className="button--primary button--large button--block"
        disabled={carga.sector === null}
        onClick={() => {
          cambiar({ paso: 2 })
          window.scrollTo(0, 0)
        }}
      >
        Seguir · Fotos y comentario
      </Button>
    </>
  )
}
