import { Button } from '@/shared/ui/Button'
import { ElegirFotos } from '../componentes/ElegirFotos'

interface FotosDelAltaProps {
  fotos: readonly File[]
  onChange: (fotos: File[]) => void
}

/** Las fotos elegidas en el alta: se suben apenas el caso tiene su RP. */
export function FotosDelAlta({ fotos, onChange }: FotosDelAltaProps) {
  return (
    <section aria-label="Fotos del vehículo">
      <h2 className="casos-subtitulo">Fotos del vehículo</h2>
      <p>Las cinco habituales o más. Se suben al dar de alta el caso, no quedan en el borrador.</p>
      <ElegirFotos
        label="Elegir fotos"
        onElegir={(nuevas) => {
          onChange([...fotos, ...nuevas])
        }}
      />
      {fotos.length === 0 ? null : (
        <ul className="casos-fotos-elegidas">
          {fotos.map((foto, indice) => (
            <li key={`${foto.name}-${foto.lastModified}-${indice}`}>
              <span>{foto.name}</span>
              <Button
                className="button--link"
                aria-label={`Quitar ${foto.name}`}
                onClick={() => {
                  onChange(fotos.filter((otra) => otra !== foto))
                }}
              >
                Quitar
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
