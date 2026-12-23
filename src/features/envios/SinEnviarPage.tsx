import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { cuando } from '@/shared/format/cuando'
import { useDraftOwner } from '@/shared/forms/draftRef'
import type { Envio } from '@/shared/offline/base'
import { descartarEnvio, reintentarEnvio } from '@/shared/offline/cola'
import { enviarPendientes } from '@/shared/offline/emisor'
import { useSinEnviar } from '@/shared/offline/useEnvios'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { rutaParaCorregir } from './rutasDeEnvios'
import './envios.css'

/** Lo cargado en este equipo que todavía no llegó al sistema: se envía solo o se resuelve acá. */
export function SinEnviarPage() {
  const envios = useSinEnviar()
  const [aDescartar, setADescartar] = useState<Envio | null>(null)
  const userId = useDraftOwner() ?? ''
  const enviar = useMutation({ mutationFn: () => enviarPendientes(userId, true) })
  const descartar = useMutation({
    mutationFn: (id: string) => descartarEnvio(userId, id),
    onSuccess: () => {
      setADescartar(null)
    },
  })

  return (
    <Screen
      title="Sin enviar"
      lead="Está guardado en este equipo. Se envía solo cuando vuelve la señal."
      actions={
        envios.length === 0 ? undefined : (
          <Button
            disabled={enviar.isPending}
            onClick={() => {
              enviar.mutate()
            }}
          >
            {enviar.isPending ? 'Enviando…' : 'Enviar ahora'}
          </Button>
        )
      }
    >
      {envios.length === 0 ? (
        <EmptyState title="No queda nada sin enviar" description="Todo lo que cargaste ya llegó." />
      ) : (
        <ul className="envios">
          {envios.map((envio) => (
            <EnvioItem
              key={envio.id}
              envio={envio}
              onDescartar={() => {
                setADescartar(envio)
              }}
            />
          ))}
        </ul>
      )}
      {aDescartar === null ? null : (
        <ConfirmDialog
          title="Descartar esta carga"
          description={`${aDescartar.titulo}: no se va a enviar y se borra de este equipo.`}
          confirmLabel="Descartar"
          pending={descartar.isPending}
          error={descartar.error?.message}
          onConfirm={() => {
            descartar.mutate(aDescartar.id)
          }}
          onClose={() => {
            setADescartar(null)
          }}
        />
      )}
    </Screen>
  )
}

function EnvioItem({ envio, onDescartar }: { envio: Envio; onDescartar: () => void }) {
  const rechazado = envio.estado === 'requiere_atencion'
  const corregir = rechazado ? rutaParaCorregir(envio.tipo, envio.id) : null
  return (
    <li className="envio">
      <strong>{envio.titulo}</strong>
      <p>{cuando(new Date(envio.creadoAt).toISOString())}</p>
      <div>
        <Chip tone={rechazado ? 'danger' : 'warning'}>
          {rechazado ? 'Hay que revisarlo' : 'No enviado'}
        </Chip>
      </div>
      {envio.error === null ? null : <p role="alert">{envio.error}</p>}
      {rechazado ? (
        <div className="envio__actions">
          {corregir === null ? (
            <Button
              onClick={() => {
                void reintentarEnvio(envio.id)
              }}
            >
              Reintentar
            </Button>
          ) : (
            <Link className="button-link" to={corregir}>
              Corregir
            </Link>
          )}
          <Button className="button--danger" onClick={onDescartar}>
            Descartar
          </Button>
        </div>
      ) : null}
    </li>
  )
}
