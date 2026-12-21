import { urlDeArchivo } from '@/shared/api/urlDeArchivo'
import type { Foto } from '../api/predioApi'
import './fotos.css'

/** Cómo estaba el vehículo: contra estas fotos se marcan solo las diferencias (§6.2). */
export function FotosDelCaso({ fotos }: { fotos: readonly Foto[] }) {
  if (fotos.length === 0) {
    return <p>No hay fotos del caso: marcá todo lo que encuentres roto.</p>
  }
  return (
    <>
      <p>Comparalo con las fotos: lo que ya venía roto no se marca.</p>
      <ul className="fotos" aria-label="Fotos del caso">
        {fotos.map((foto, indice) => (
          <li key={foto.uuid}>
            <a href={urlDeArchivo(foto.url)} target="_blank" rel="noreferrer">
              <img src={urlDeArchivo(foto.url_miniatura)} alt={`Foto ${indice + 1} del caso`} />
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}
