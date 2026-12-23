import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { CheckboxGroup } from '@/shared/ui/CheckboxGroup'
import { FormMessage } from '@/shared/ui/FormMessage'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { AvisosDeCompania } from '../api/avisosApi'
import { useAvisosDeCompania, useGuardarAvisosDeCompania } from './useCompanias'

type Elegidos = ReadonlyMap<number, string[]>

/** Aviso por aviso y tramitador por tramitador, con el mismo detalle que un permiso (§6.1). */
export function QuienRecibeCadaAviso({ compania, edita }: { compania: number; edita: boolean }) {
  const avisos = useAvisosDeCompania(compania)
  return (
    <section className="casos-parte" aria-labelledby="quien-recibe">
      <h2 id="quien-recibe" className="casos-subtitulo">
        A quién le llega cada aviso
      </h2>
      {avisos.isPending ? <LoadingState label="Cargando los avisos…" /> : null}
      {avisos.isError ? (
        <QueryProblem error={avisos.error} onRetry={() => void avisos.refetch()} />
      ) : null}
      {avisos.data !== undefined && !edita ? <SoloMirar avisos={avisos.data} /> : null}
      {avisos.data === undefined || !edita ? null : (
        <Grilla
          key={avisos.data.tramitadores.map(({ id }) => id).join('-')}
          compania={compania}
          avisos={avisos.data}
        />
      )}
    </section>
  )
}

/** Quien solo consulta ve a quién le llega cada aviso, sin casilleros que no puede tocar. */
function SoloMirar({ avisos }: { avisos: AvisosDeCompania }) {
  const { tramitadores, avisos_disponibles } = avisos
  if (tramitadores.length === 0) return <p>La compañía todavía no tiene tramitadores.</p>
  const nombreDe = (tipo: string) =>
    avisos_disponibles.find(({ tipo_aviso }) => tipo_aviso === tipo)?.nombre ?? tipo
  return (
    <>
      <p>Desde acá no podés cambiar nada.</p>
      <ul aria-label="A quién le llega cada aviso, tramitador por tramitador">
        {tramitadores.map(({ id, nombre, activo, avisos: suyos }) => (
          <li key={id}>
            {activo ? nombre : `${nombre} · dado de baja`}:{' '}
            {suyos.length === 0
              ? 'No le llega ningún aviso'
              : `Le llega ${suyos.map(nombreDe).join(', ')}`}
          </li>
        ))}
      </ul>
    </>
  )
}

function Grilla({ compania, avisos }: { compania: number; avisos: AvisosDeCompania }) {
  const [cambios, setCambios] = useState<Elegidos>(new Map())
  const guardar = useGuardarAvisosDeCompania(compania)
  const { tramitadores, avisos_disponibles } = avisos

  if (tramitadores.length === 0) return <p>Sumá primero un tramitador.</p>
  if (avisos_disponibles.length === 0) {
    return <p>Todavía no hay textos de avisos cargados para mandar por correo.</p>
  }
  const opciones = avisos_disponibles.map(({ tipo_aviso, nombre, activo }) => ({
    value: tipo_aviso,
    label: activo ? nombre : `${nombre} (apagado)`,
  }))
  const guardarTodo = () => {
    guardar.mutate(
      tramitadores.map(({ id, avisos: actuales }) => ({ id, avisos: cambios.get(id) ?? actuales })),
      {
        onSuccess: () => {
          setCambios(new Map())
        },
      },
    )
  }

  return (
    <>
      <div className="casos-grilla">
        {tramitadores.map(({ id, nombre, email, activo, avisos: actuales }) => (
          <CheckboxGroup
            key={id}
            legend={activo ? nombre : `${nombre} · dado de baja`}
            hint={email ?? 'Sin correo'}
            options={opciones}
            value={cambios.get(id) ?? actuales}
            onChange={(elegidos) => {
              setCambios(new Map(cambios).set(id, elegidos))
            }}
          />
        ))}
      </div>
      <FormMessage message={guardar.error?.message} />
      <FormMessage
        tone="success"
        message={cambios.size === 0 && guardar.isSuccess ? guardar.data.message : undefined}
      />
      <div className="screen__actions">
        <Button
          className="button--primary"
          disabled={cambios.size === 0 || guardar.isPending}
          onClick={guardarTodo}
        >
          {guardar.isPending ? 'Guardando…' : 'Guardar a quién le llega'}
        </Button>
      </div>
    </>
  )
}
