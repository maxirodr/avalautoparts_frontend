import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import {
  CLAVE_COMPACTACION,
  type Compactacion,
  type DesdeDonde,
  type ParteACompactar,
} from './compactacionApi'
import { CompactarDialog } from './CompactarDialog'
import { EstadoDeLaMarca } from './EstadoDeLaMarca'
import { PERMISO_DE_COMPACTAR } from './permisosDeCompactacion'
import './compactacion.css'

interface CompactarDesdeElPatioProps {
  /** El vehículo (su caso). */
  caso: string
  /** Cómo se lo nombra en el botón: «RP 99001». */
  nombre: string
  /** La palabra del botón: «Compactar» en el patio, «Mandar a compactar» en logística. */
  etiqueta?: string
  /** El servidor ya dice que está marcado o esperando: no se ofrece de nuevo. */
  yaDecidido?: boolean
  parte?: ParteACompactar | null
  desde?: Exclude<DesdeDonde, 'lista'>
  dondeEsta?: string | null
  /** La marca ya quedó: para que quien la muestra vuelva a pedir sus datos. */
  onMarcado?: () => void
}

/**
 * «Compactar», sobre el vehículo: la decisión directa desde el patio o desde logística, con «¿está seguro?»
 * y motivo. Solo la ve quien puede marcar. Después muestra cómo quedó: marcado sigue ocupando su lugar.
 */
export function CompactarDesdeElPatio(props: CompactarDesdeElPatioProps) {
  const { caso, nombre, parte = null, desde = 'patio', dondeEsta = null, onMarcado } = props
  const { etiqueta = 'Compactar', yaDecidido = false } = props
  const queryClient = useQueryClient()
  const marca = useCan(PERMISO_DE_COMPACTAR)
  const [abierto, setAbierto] = useState(false)
  const [hecho, setHecho] = useState<{ compactacion: Compactacion; mensaje: string | null } | null>(
    null,
  )
  if (!marca || (yaDecidido && hecho === null)) return null
  return (
    <div className="compactacion__directo">
      {hecho === null ? (
        <Button
          aria-label={`${etiqueta} ${nombre}`}
          onClick={() => {
            setAbierto(true)
          }}
        >
          {etiqueta}
        </Button>
      ) : (
        <div role="status">
          {hecho.mensaje === null ? null : <p>{hecho.mensaje}</p>}
          <EstadoDeLaMarca compactacion={hecho.compactacion} dondeEsta={dondeEsta} />
        </div>
      )}
      {abierto ? (
        <CompactarDialog
          caso={caso}
          desde={desde}
          parte={parte}
          onListo={(compactacion, mensaje) => {
            setHecho({ compactacion, mensaje })
            setAbierto(false)
            void queryClient.invalidateQueries({ queryKey: CLAVE_COMPACTACION })
            onMarcado?.()
          }}
          onClose={() => {
            setAbierto(false)
          }}
        />
      ) : null}
    </div>
  )
}
