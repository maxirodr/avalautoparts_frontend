import { useMutation } from '@tanstack/react-query'
import { useCallback, useId, useState } from 'react'
import { useDraftOwner } from '@/shared/forms/draftRef'
import { achicarFoto } from '@/shared/offline/achicarFoto'
import type { Envio, FotoGuardada } from '@/shared/offline/base'
import { encolar, quitarEnvio } from '@/shared/offline/cola'
import { useEnvios } from '@/shared/offline/useEnvios'
import { nuevoUuid } from '@/shared/offline/uuid'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import './fotos.css'

interface FotosDeLaRecepcionProps {
  recepcion: string
  nombre: string
  /** La recepción ya está en el sistema: cada foto sale sola, sin esperar a que se confirme. */
  yaRecibida?: boolean
}

/** Las fotos del vehículo, sin tope. Quedan en el celular hasta que se envían (ADR-006 §3). */
export function FotosDeLaRecepcion({
  recepcion,
  nombre,
  yaRecibida = false,
}: FotosDeLaRecepcionProps) {
  const inputId = useId()
  const userId = useDraftOwner() ?? ''
  const [sumadas, setSumadas] = useState(0)
  const path = `/predio/recepciones/${recepcion}/fotos`
  const guardadas = useEnvios().filter((envio) => envio.path === path)

  const sumar = useMutation({
    mutationFn: async (archivos: readonly File[]) => {
      for (const archivo of archivos) {
        await encolar({
          id: nuevoUuid(),
          userId,
          tipo: 'foto_recepcion',
          titulo: `Foto de ${nombre}`,
          path,
          foto: await achicarFoto(archivo),
          ...(yaRecibida ? {} : { dependeDe: recepcion, enCurso: true }),
        })
        setSumadas((cuantas) => cuantas + 1)
      }
    },
  })
  const sacadas = yaRecibida ? sumadas : guardadas.length

  return (
    <section className="recepcion__bloque" aria-label="Fotos del vehículo">
      <h2>Fotos del vehículo</h2>
      <p role="status">{sacadas === 1 ? '1 sacada · sin tope' : `${sacadas} sacadas · sin tope`}</p>
      <ul className="fotos">
        {guardadas.map((envio, indice) => (
          <FotoSacada key={envio.id} envio={envio} numero={indice + 1} />
        ))}
      </ul>
      <FormMessage message={sumar.error?.message} />
      <label className="sacar-foto" htmlFor={inputId}>
        {sumar.isPending ? 'Guardando…' : sacadas === 0 ? 'Sacar foto' : 'Sacar otra foto'}
        <input
          id={inputId}
          type="file"
          accept="image/*"
          capture="environment"
          disabled={sumar.isPending}
          onChange={(event) => {
            const archivos = [...(event.target.files ?? [])]
            event.target.value = ''
            if (archivos.length > 0) sumar.mutate(archivos)
          }}
        />
      </label>
    </section>
  )
}

function FotoSacada({ envio, numero }: { envio: Envio; numero: number }) {
  return (
    <li>
      {envio.foto === null ? null : <FotoLocal foto={envio.foto} alt={`Foto ${numero}`} />}
      {envio.estado === 'en_curso' ? (
        <Button
          className="button--link"
          aria-label={`Quitar la foto ${numero}`}
          onClick={() => {
            void quitarEnvio(envio.id)
          }}
        >
          Quitar
        </Button>
      ) : (
        <span>No enviada</span>
      )}
    </li>
  )
}

function FotoLocal({ foto, alt }: { foto: FotoGuardada; alt: string }) {
  const mostrar = useCallback(
    (imagen: HTMLImageElement | null) => {
      if (imagen === null) return undefined
      const url = URL.createObjectURL(new Blob([foto.bytes], { type: foto.mime }))
      imagen.src = url
      return () => {
        URL.revokeObjectURL(url)
      }
    },
    [foto],
  )
  return <img ref={mostrar} alt={alt} />
}
