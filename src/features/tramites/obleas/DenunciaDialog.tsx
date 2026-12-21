import { adjuntarDenuncia, type Oblea } from '../api/obleasApi'
import { SubirArchivoDialog } from '../components/SubirArchivoDialog'
import { useCambiarYRefrescar } from '../hooks/useTramites'

interface DenunciaDialogProps {
  oblea: Oblea
  onClose: () => void
  onHecho: (mensaje: string | null) => void
}

export function DenunciaDialog({ oblea, onClose, onHecho }: DenunciaDialogProps) {
  const adjuntar = useCambiarYRefrescar((archivo: File) => adjuntarDenuncia(oblea.uuid, archivo))
  return (
    <SubirArchivoDialog
      title={`Denuncia de la oblea ${oblea.numero}`}
      description="Un PDF, o una imagen JPG o PNG de la denuncia hecha al ente."
      accept="application/pdf,image/jpeg,image/png"
      pending={adjuntar.isPending}
      onClose={onClose}
      onSubir={(archivo, alFallar) => {
        adjuntar.mutate(archivo, {
          onSuccess: ({ message }) => {
            onHecho(message)
          },
          onError: alFallar,
        })
      }}
    />
  )
}
