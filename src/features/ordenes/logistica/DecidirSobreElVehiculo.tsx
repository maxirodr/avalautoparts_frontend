import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { CompactarDesdeElPatio } from '@/features/stock/compactacion/CompactarDesdeElPatio'
import { Button } from '@/shared/ui/Button'
import {
  CLAVE_LOGISTICA_DE_ORDENES,
  type UnidadEnLogistica,
  type VehiculoEnLogistica,
} from '../api/logisticaApi'
import { PERMISO_DE_MANDAR_A_DESARMAR } from '../permisosDeOrdenes'
import { MandarADesarmarDialog } from './MandarADesarmarDialog'
import { nombreDeLaParte } from './nombreDeLaParte'

interface DecidirSobreElVehiculoProps {
  vehiculo: VehiculoEnLogistica
  onAviso: (mensaje: string | null) => void
}

/**
 * Las dos decisiones de la pantalla de logística (§6.1): mandar el vehículo al desarme de interior o mandarlo a
 * compactar, cada una con su permiso. Si se puede o no, lo dice el servidor.
 */
export function DecidirSobreElVehiculo({ vehiculo, onAviso }: DecidirSobreElVehiculoProps) {
  const queryClient = useQueryClient()
  const manda = useCan(PERMISO_DE_MANDAR_A_DESARMAR)
  const [aMandar, setAMandar] = useState<UnidadEnLogistica | null>(null)
  const rp = vehiculo.rp === null ? 'Vehículo sin RP' : `RP ${String(vehiculo.rp)}`
  const nombre = (unidad: UnidadEnLogistica) =>
    unidad.parte === null ? rp : `${nombreDeLaParte(unidad) ?? ''} del ${rp}`
  const refrescar = () =>
    void queryClient.invalidateQueries({ queryKey: CLAVE_LOGISTICA_DE_ORDENES })
  return (
    <div className="logistica-decidir">
      {vehiculo.unidades.map((unidad) => (
        <div key={unidad.estructura_uuid ?? 'entero'} className="logistica-decidir__unidad">
          {manda && unidad.se_puede_mandar_a_desarmar ? (
            <Button
              aria-label={`Mandar al desarme de interior: ${nombre(unidad)}`}
              onClick={() => {
                onAviso(null)
                setAMandar(unidad)
              }}
            >
              Mandar al desarme de interior
            </Button>
          ) : null}
          <CompactarDesdeElPatio
            caso={vehiculo.caso_uuid}
            nombre={nombre(unidad)}
            etiqueta="Mandar a compactar"
            parte={unidad.parte}
            desde="logistica"
            dondeEsta={unidad.donde_esta}
            yaDecidido={unidad.compactacion !== null}
            onMarcado={refrescar}
          />
        </div>
      ))}
      {aMandar === null ? null : (
        <MandarADesarmarDialog
          caso={vehiculo.caso_uuid}
          nombre={nombre(aMandar)}
          unidad={aMandar}
          onMandado={(mensaje) => {
            setAMandar(null)
            onAviso(mensaje)
            refrescar()
          }}
          onClose={() => {
            setAMandar(null)
          }}
        />
      )}
    </div>
  )
}
