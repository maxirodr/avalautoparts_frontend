import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { subirPapel } from '../api/tramitesApi'
import { SubirArchivoDialog } from '../components/SubirArchivoDialog'
import { useCambiarYRefrescar } from '../hooks/useTramites'

interface SubirPapelProps {
  casoUuid: string
  tipo: string
  nombre: string
  yaEsta: boolean
  onHecho: (mensaje: string | null) => void
}

/** Un papel escaneado del trámite. Subir otro reemplaza al que se usa; el anterior queda guardado. */
export function SubirPapel({ casoUuid, tipo, nombre, yaEsta, onHecho }: SubirPapelProps) {
  const [abierto, setAbierto] = useState(false)
  const subir = useCambiarYRefrescar((archivo: File) => subirPapel(casoUuid, tipo, archivo))
  const cerrar = () => {
    setAbierto(false)
  }
  return (
    <>
      <Button
        aria-label={`${yaEsta ? 'Reemplazar' : 'Subir'}: ${nombre}`}
        onClick={() => {
          onHecho(null)
          setAbierto(true)
        }}
      >
        {yaEsta ? 'Reemplazar' : 'Subir'}
      </Button>
      {abierto ? (
        <SubirArchivoDialog
          title={nombre}
          description="Un PDF, o una imagen JPG o PNG. Queda guardado con los documentos del vehículo."
          accept="application/pdf,image/jpeg,image/png"
          pending={subir.isPending}
          onClose={cerrar}
          onSubir={(archivo, alFallar) => {
            subir.mutate(archivo, {
              onSuccess: ({ message }) => {
                cerrar()
                onHecho(message)
              },
              onError: alFallar,
            })
          }}
        />
      ) : null}
    </>
  )
}
