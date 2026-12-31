import { urlDeArchivo } from '@/shared/api/urlDeArchivo'
import { cuando } from '@/shared/format/cuando'
import type { Mensaje } from '../api/consultasApi'

/** El ida y vuelta entre el mostrador y el predio, con sus fotos: queda registrado quién dijo qué y cuándo. */
export function HiloDeLaConsulta({ mensajes }: { mensajes: readonly Mensaje[] }) {
  return (
    <ol className="hilo" aria-label="Mensajes">
      {mensajes.map((mensaje) => {
        const quien = mensaje.de_buscador ? 'Buscador' : 'Vendedor'
        return (
          <li
            key={mensaje.uuid}
            className={
              mensaje.de_buscador ? 'hilo__mensaje hilo__mensaje--buscador' : 'hilo__mensaje'
            }
          >
            <p className="hilo__quien">
              <strong>
                {mensaje.autor === null ? quien : `${quien} · ${mensaje.autor.nombre}`}
              </strong>{' '}
              <time dateTime={mensaje.created_at}>{cuando(mensaje.created_at)}</time>
            </p>
            {mensaje.texto === null ? null : <p className="hilo__texto">{mensaje.texto}</p>}
            {mensaje.foto === null ? null : (
              <a href={urlDeArchivo(mensaje.foto.url)} target="_blank" rel="noreferrer">
                <img
                  className="hilo__foto"
                  src={urlDeArchivo(mensaje.foto.url_miniatura)}
                  alt={`Foto que mandó ${mensaje.autor?.nombre ?? quien}`}
                  loading="lazy"
                />
              </a>
            )}
          </li>
        )
      })}
    </ol>
  )
}
