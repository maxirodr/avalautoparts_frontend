import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { CompactarDesdeElPatio } from '@/features/stock/compactacion/CompactarDesdeElPatio'
import { useDraftOwner } from '@/shared/forms/draftRef'
import { descartarEnvio, encolar } from '@/shared/offline/cola'
import { nuevoUuid } from '@/shared/offline/uuid'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import type { Vehiculo } from '../api/predioApi'
import { ElegirSector } from '../components/ElegirSector'
import { nombreDelVehiculo } from '../recepcion/cargaDeRecepcion'
import { BuscarEnElPredio } from './BuscarEnElPredio'
import { Cambiado } from './Cambiado'
import '../components/recepcion.css'

interface Lugar {
  uuid: string
  nombre: string
}

/** Lleva un vehículo ya recibido a otro sector (§6.2). El lugar anterior queda libre. */
export function CambioDeLugarPage() {
  const userId = useDraftOwner() ?? ''
  const queryClient = useQueryClient()
  const [vehiculo, setVehiculo] = useState<Vehiculo | null>(null)
  const [lugar, setLugar] = useState<Lugar | null>(null)
  const [enviado, setEnviado] = useState<{ id: string; titulo: string; lugar: string } | null>(null)

  const cambiar = useMutation({
    mutationFn: async (cambio: { vehiculo: Vehiculo; lugar: Lugar }) => {
      const id = nuevoUuid()
      const titulo = nombreDelVehiculo(cambio.vehiculo)
      await encolar({
        id,
        userId,
        tipo: 'cambio_de_lugar',
        titulo: `${titulo} a ${cambio.lugar.nombre}`,
        path: `/predio/vehiculos/${encodeURIComponent(cambio.vehiculo.uuid)}/ubicacion`,
        cuerpo: { uuid: id, sector_uuid: cambio.lugar.uuid },
      })
      await queryClient.invalidateQueries({ queryKey: ['envios-locales'] })
      return { id, titulo, lugar: cambio.lugar.nombre }
    },
    onSuccess: setEnviado,
  })

  const empezarDeNuevo = () => {
    setVehiculo(null)
    setLugar(null)
    setEnviado(null)
  }

  const elegirOtroLugar = async (id: string) => {
    await descartarEnvio(userId, id)
    await queryClient.invalidateQueries({ queryKey: ['predio', 'lugares-libres'] })
    setLugar(null)
    setEnviado(null)
  }

  return (
    <Screen title="Cambiar de lugar" lead="El sector que deja queda libre.">
      {enviado === null ? (
        <div className="recepcion">
          {vehiculo === null ? (
            <BuscarEnElPredio onElegir={setVehiculo} />
          ) : (
            <section className="recepcion__resumen">
              <strong>{nombreDelVehiculo(vehiculo)}</strong>
              <span>{`Ahora está en ${vehiculo.ubicacion ?? ''}`}</span>
              <Button onClick={empezarDeNuevo}>Buscar otro vehículo</Button>
              <CompactarDesdeElPatio
                caso={vehiculo.uuid}
                nombre={nombreDelVehiculo(vehiculo)}
                dondeEsta={vehiculo.ubicacion}
              />
            </section>
          )}
          <ElegirSector
            elegido={lugar?.uuid ?? null}
            soloMirar={vehiculo === null}
            onElegir={setLugar}
          />
          <FormMessage message={cambiar.error?.message} />
          {vehiculo === null ? null : (
            <Button
              className="button--primary button--large button--block"
              disabled={lugar === null || cambiar.isPending}
              onClick={() => {
                if (lugar !== null) cambiar.mutate({ vehiculo, lugar })
              }}
            >
              {lugar === null ? 'Elegí el lugar nuevo' : `Pasarlo a ${lugar.nombre}`}
            </Button>
          )}
        </div>
      ) : (
        <Cambiado
          {...enviado}
          onOtro={empezarDeNuevo}
          onOtroLugar={() => {
            void elegirOtroLugar(enviado.id)
          }}
        />
      )}
    </Screen>
  )
}
