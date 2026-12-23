import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { compartirFoto, descargarFoto, sePuedeCompartir } from '@/shared/api/compartirArchivo'
import { urlDeArchivo } from '@/shared/api/urlDeArchivo'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import type { FichaDePieza } from '../api/stockApi'

/** La foto que se le muestra o se le manda al cliente; sin foto propia, las del vehículo (§6.4). */
export function FotoDeLaPieza({ ficha }: { ficha: FichaDePieza }) {
  const [elegida, setElegida] = useState(0)
  const { nombre, rp } = ficha
  const sonPropias = ficha.fotos.length > 0
  const fotos = sonPropias ? ficha.fotos : ficha.fotos_del_vehiculo
  const foto = fotos[elegida]
  const archivo = [nombre, rp === null ? null : `RP ${String(rp)}`].filter(Boolean).join(' ')
  const descargar = useMutation({ mutationFn: (url: string) => descargarFoto(url, archivo) })
  const compartir = useMutation({ mutationFn: (url: string) => compartirFoto(url, archivo) })

  if (foto === undefined) {
    return <p className="ficha__sin-foto">Todavía no hay fotos de esta pieza ni de su vehículo.</p>
  }
  return (
    <section className="ficha__foto" aria-label="Foto">
      <img src={urlDeArchivo(foto.url)} alt={sonPropias ? nombre : `Vehículo de ${nombre}`} />
      {sonPropias ? null : <p>La pieza no tiene foto propia: esta es del vehículo del que sale.</p>}
      {fotos.length > 1 ? (
        <ul className="ficha__miniaturas">
          {fotos.map(({ uuid, url_miniatura }, indice) => (
            <li key={uuid}>
              <button
                type="button"
                aria-label={`Ver la foto ${indice + 1}`}
                aria-pressed={indice === elegida}
                onClick={() => {
                  setElegida(indice)
                }}
              >
                <img src={urlDeArchivo(url_miniatura)} alt="" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="ficha__acciones">
        <Button
          disabled={descargar.isPending}
          onClick={() => {
            descargar.mutate(foto.url)
          }}
        >
          Descargar la foto
        </Button>
        {sePuedeCompartir() ? (
          <Button
            disabled={compartir.isPending}
            onClick={() => {
              compartir.mutate(foto.url)
            }}
          >
            Compartir la foto
          </Button>
        ) : null}
      </div>
      <FormMessage message={descargar.error?.message ?? compartir.error?.message} />
    </section>
  )
}
