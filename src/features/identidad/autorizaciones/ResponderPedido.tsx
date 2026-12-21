import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import type { Autorizacion, Respuesta } from './autorizacionesApi'
import { ResolverDialog } from './ResolverDialog'
import './autorizaciones.css'

interface ResponderPedidoProps {
  autorizacion: Autorizacion
  onDone: (message: string) => void
}

/** Autorizar o rechazar. Quién puede lo dice el servidor: nadie responde su propio pedido. */
export function ResponderPedido({ autorizacion, onDone }: ResponderPedidoProps) {
  const [respuesta, setRespuesta] = useState<Respuesta | null>(null)
  if (!autorizacion.puede_resolver) return null
  return (
    <div className="pedido__acciones">
      <Button
        aria-label={`Autorizar: ${autorizacion.resumen}`}
        onClick={() => {
          setRespuesta('aprobar')
        }}
      >
        Autorizar
      </Button>
      <Button
        aria-label={`Rechazar: ${autorizacion.resumen}`}
        onClick={() => {
          setRespuesta('rechazar')
        }}
      >
        Rechazar
      </Button>
      {respuesta === null ? null : (
        <ResolverDialog
          autorizacion={autorizacion}
          respuesta={respuesta}
          onClose={() => {
            setRespuesta(null)
          }}
          onDone={(mensaje) => {
            setRespuesta(null)
            onDone(mensaje)
          }}
        />
      )}
    </div>
  )
}
