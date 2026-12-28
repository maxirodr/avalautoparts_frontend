import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { subirFoto, type FichaDelCaso, type FotoDelCaso } from '../api/fichaApi'
import { ElegirFotos } from '../componentes/ElegirFotos'
import { useCambiarParteDelCaso } from '../useCasos'
import { EncuadreDialog } from './EncuadreDialog'

/** Las fotos en el formato del ente (3×2), sin tope de cantidad. */
export function FotosDelVehiculo({ caso }: { caso: FichaDelCaso }) {
  const edita = useCan('casos.editar')
  const [encuadrando, setEncuadrando] = useState<FotoDelCaso | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const subir = useCambiarParteDelCaso(caso.uuid, (foto: File) => subirFoto(caso.uuid, foto))

  const subirTodas = async (fotos: File[]) => {
    setAviso(null)
    let guardadas = 0
    // De a una: con señal despareja, lo que ya subió queda. El error lo muestra la mutación.
    for (const foto of fotos) {
      const siguio = await subir.mutateAsync(foto).then(
        () => true,
        () => false,
      )
      if (!siguio) break
      guardadas += 1
    }
    if (guardadas > 0)
      setAviso(guardadas === 1 ? 'Se guardó 1 foto.' : `Se guardaron ${guardadas} fotos.`)
  }

  return (
    <section aria-labelledby="fotos-del-vehiculo">
      <h2 id="fotos-del-vehiculo" className="casos-subtitulo">
        Fotos del vehículo ({caso.fotos.length})
      </h2>
      {edita ? (
        <ElegirFotos
          label={subir.isPending ? 'Subiendo…' : 'Sumar fotos'}
          disabled={subir.isPending}
          onElegir={(fotos) => void subirTodas(fotos)}
        />
      ) : null}
      <FormMessage tone="success" message={aviso} />
      <FormMessage message={subir.error?.message} />
      {caso.fotos.length === 0 ? (
        <p>Todavía no hay fotos.</p>
      ) : (
        <ul className="casos-fotos">
          {caso.fotos.map((foto, indice) => (
            <li key={foto.uuid}>
              <a href={foto.url} target="_blank" rel="noreferrer">
                <img
                  src={foto.url_miniatura}
                  alt={`Foto ${indice + 1} del vehículo`}
                  loading="lazy"
                  width="300"
                  height="200"
                />
              </a>
              {edita && foto.url_original !== null ? (
                <Button
                  aria-label={`Encuadrar la foto ${indice + 1}`}
                  onClick={() => {
                    setAviso(null)
                    setEncuadrando(foto)
                  }}
                >
                  Encuadrar
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {encuadrando === null || encuadrando.url_original === null ? null : (
        <EncuadreDialog
          caso={caso.uuid}
          foto={encuadrando.uuid}
          original={encuadrando.url_original}
          onClose={() => {
            setEncuadrando(null)
          }}
          onDone={(mensaje) => {
            setEncuadrando(null)
            setAviso(mensaje)
          }}
        />
      )}
    </section>
  )
}
