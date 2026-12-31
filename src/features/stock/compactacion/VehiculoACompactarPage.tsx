import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useCan, useCanAny } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { RUTA_COMPACTACION } from '../rutasDeStock'
import {
  CLAVE_COMPACTACION,
  claveDelDetalle,
  fetchDetalle,
  registrarRetiro,
  type UnidadConDetalle,
} from './compactacionApi'
import { CompactarDialog } from './CompactarDialog'
import { PERMISO_DE_COMPACTAR, PERMISOS_DE_RETIRO } from './permisosDeCompactacion'
import { PiezasDelVehiculo } from './PiezasDelVehiculo'
import { nombreDeLaUnidad, queParte, rpDe } from './textos'
import { UnidadDelDetalle } from './UnidadDelDetalle'
import './compactacion.css'

type Abierto = { que: 'marcar' | 'retirar'; unidad: UnidadConDetalle } | null

/** El detalle de un candidato (C.4): sus cuentas, lo que sigue puesto y lo pendiente, antes de marcarlo. */
export function VehiculoACompactarPage() {
  const { caso = '' } = useParams()
  const queryClient = useQueryClient()
  const marca = useCan(PERMISO_DE_COMPACTAR)
  const retira = useCanAny(PERMISOS_DE_RETIRO)
  const [abierto, setAbierto] = useState<Abierto>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const detalle = useQuery({
    queryKey: claveDelDetalle(caso),
    queryFn: async () => (await fetchDetalle(caso)).data,
  })
  const terminar = (mensaje: string | null) => {
    setAviso(mensaje)
    setAbierto(null)
    void queryClient.invalidateQueries({ queryKey: CLAVE_COMPACTACION })
  }
  const retirar = useMutation({
    mutationFn: (uuid: string) => registrarRetiro(uuid),
    onSuccess: ({ message }) => {
      terminar(message)
    },
  })

  if (detalle.isPending) return <LoadingState label="Cargando el vehículo…" />
  if (detalle.isError) {
    return <QueryProblem error={detalle.error} onRetry={() => void detalle.refetch()} />
  }
  const { data } = detalle
  const [primera] = data.a_compactar
  const abrir = (que: 'marcar' | 'retirar', unidad: UnidadConDetalle) => {
    setAviso(null)
    retirar.reset()
    setAbierto({ que, unidad })
  }
  return (
    <Screen
      title={primera === undefined ? 'Vehículo' : rpDe(primera)}
      lead={`${primera?.vehiculo ?? 'Vehículo'} · detalle antes de compactar`}
      actions={
        <Link className="button-link" to={RUTA_COMPACTACION}>
          Volver a la lista
        </Link>
      }
    >
      <FormMessage tone="success" message={aviso} />
      <FormMessage
        tone="info"
        message={
          data.dado_de_baja
            ? null
            : 'Este vehículo todavía no tiene cargada su baja: solo se compacta un vehículo dado de baja.'
        }
      />
      {data.partido ? (
        <p className="compactacion__nota">
          El vehículo está partido: cada parte se marca y se retira por separado.
        </p>
      ) : null}
      {data.a_compactar.map((unidad) => (
        <UnidadDelDetalle key={unidad.estructura_uuid ?? 'entero'} unidad={unidad}>
          {marca && unidad.compactacion === null ? (
            <Button
              className="button--primary button--large"
              aria-label={`Marcar listo para compactar: ${queParte(unidad)}`}
              onClick={() => {
                abrir('marcar', unidad)
              }}
            >
              Marcar listo para compactar
            </Button>
          ) : null}
          {retira && unidad.compactacion?.estado === 'marcada' ? (
            <Button
              className="button--primary button--large"
              aria-label={`Registrar que se lo llevaron: ${queParte(unidad)}`}
              onClick={() => {
                abrir('retirar', unidad)
              }}
            >
              Registrar que se lo llevaron
            </Button>
          ) : null}
        </UnidadDelDetalle>
      ))}
      <PiezasDelVehiculo
        titulo="Faltantes"
        vacio="No tiene piezas registradas como faltantes."
        piezas={data.faltantes}
      />
      <PiezasDelVehiculo
        titulo="En el depósito"
        vacio="No tiene piezas en el depósito."
        piezas={data.en_deposito}
      />
      {abierto?.que === 'marcar' ? (
        <CompactarDialog
          caso={caso}
          desde="lista"
          parte={abierto.unidad.parte}
          onListo={(_, mensaje) => {
            terminar(mensaje)
          }}
          onClose={() => {
            setAbierto(null)
          }}
        />
      ) : null}
      {abierto?.que === 'retirar' && abierto.unidad.compactacion !== null ? (
        <ConfirmDialog
          title={`¿Se llevaron ${nombreDeLaUnidad(abierto.unidad)}?`}
          description="Al registrarlo, el lugar que ocupa queda libre y lo que tenía puesto se da por compactado. No tiene vuelta atrás."
          confirmLabel="Sí, se lo llevaron"
          pending={retirar.isPending}
          error={retirar.error?.message}
          onConfirm={() => {
            if (abierto.unidad.compactacion !== null)
              retirar.mutate(abierto.unidad.compactacion.uuid)
          }}
          onClose={() => {
            setAbierto(null)
          }}
        />
      ) : null}
    </Screen>
  )
}
