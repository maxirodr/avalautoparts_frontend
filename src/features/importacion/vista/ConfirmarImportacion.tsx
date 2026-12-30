import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import type { DetalleDeLaCorrida } from '../api/corridasApi'
import { descargarRechazos } from '../api/corridasApi'
import { useConfirmarCorrida } from '../hooks/useImportacion'

const filas = (cantidad: number) => `${String(cantidad)} ${cantidad === 1 ? 'fila' : 'filas'}`

/** Confirmar carga las filas que entran; las que hay que revisar quedan en el informe de errores. */
export function ConfirmarImportacion({ corrida }: { corrida: DetalleDeLaCorrida }) {
  const [preguntando, setPreguntando] = useState(false)
  const [descarga, setDescarga] = useState<string | null>(null)
  const confirmar = useConfirmarCorrida(corrida.uuid)
  const { validas, rechazadas } = corrida.filas

  const descargar = () => {
    setDescarga(null)
    descargarRechazos(corrida.uuid).catch((error: unknown) => {
      setDescarga(error instanceof Error ? error.message : 'No se pudo descargar el informe.')
    })
  }

  return (
    <>
      <FormMessage tone="success" message={confirmar.data?.message} />
      <div className="importacion-acciones">
        {corrida.se_puede_confirmar ? (
          <Button
            className="button--primary"
            onClick={() => {
              confirmar.reset()
              setPreguntando(true)
            }}
          >
            Confirmar la importación
          </Button>
        ) : null}
        {rechazadas > 0 ? (
          <Button onClick={descargar}>Descargar el informe de errores</Button>
        ) : null}
      </div>
      <FormMessage message={descarga} />
      {preguntando ? (
        <ConfirmDialog
          title="Confirmar la importación"
          description={
            rechazadas > 0
              ? `Se cargan ${filas(validas)}. ${filas(rechazadas)} para revisar no se cargan: quedan en el informe de errores. No se vuelve atrás.`
              : `Se cargan ${filas(validas)}. No se vuelve atrás.`
          }
          confirmLabel="Sí, cargar"
          pending={confirmar.isPending}
          error={confirmar.error?.message}
          onConfirm={() => {
            confirmar.mutate(undefined, {
              onSuccess: () => {
                setPreguntando(false)
              },
            })
          }}
          onClose={() => {
            setPreguntando(false)
          }}
        />
      ) : null}
    </>
  )
}
