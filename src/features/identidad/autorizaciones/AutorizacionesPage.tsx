import { useState } from 'react'
import { useCan, useCanAny } from '@/app/permissions/PermissionsContext'
import { Screen } from '@/shared/ui/Screen'
import { SideFilter } from '@/shared/ui/SideFilter'
import { PedidosDeAutorizacion } from './PedidosDeAutorizacion'
import { TiposDeAutorizacion } from './TiposDeAutorizacion'

const VISTAS = [
  { value: 'pendientes', label: 'Esperan tu respuesta' },
  { value: 'mias', label: 'Lo que pediste' },
] as const
const TIPOS = { value: 'tipos', label: 'Qué pide autorización' } as const

/** Autorización de un superior (§6.5): lo que espera mi respuesta, lo que pedí y qué la necesita. */
export function AutorizacionesPage() {
  const configura = useCan('parametros.editar')
  // Quien solo consulta también ve qué pide autorización, sin poder cambiarlo.
  const veLosTipos = useCanAny(['parametros.editar', 'identidad.consultar'])
  const opciones = veLosTipos ? [...VISTAS, TIPOS] : VISTAS
  const [vista, setVista] = useState<(typeof opciones)[number]['value']>('pendientes')

  return (
    <Screen
      title="Autorizaciones"
      lead="Lo que necesita el visto bueno de un superior antes de aplicarse"
      foot="Nadie autoriza su propio pedido. Cada respuesta queda en el registro de actividad."
      side={
        <SideFilter
          title="Pedidos"
          value={vista}
          onChange={(elegida) => {
            const opcion = opciones.find(({ value }) => value === elegida)
            if (opcion !== undefined) setVista(opcion.value)
          }}
          options={opciones}
        />
      }
    >
      {vista === 'tipos' ? (
        <TiposDeAutorizacion cambia={configura} />
      ) : (
        <PedidosDeAutorizacion key={vista} bandeja={vista} />
      )}
    </Screen>
  )
}
