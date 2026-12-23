import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { useDebounced } from '@/shared/ui/useDebounced'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { NOMBRE_DEL_TIPO, TIPOS_DE_OBLEA, type Oblea } from '../api/obleasApi'
import { DenunciaDialog } from './DenunciaDialog'
import { ESTADOS_DE_OBLEA } from './estadosDeOblea'
import { ObleasTabla } from './ObleasTabla'
import { PerdidaDialog } from './PerdidaDialog'
import { useObleas } from './useObleas'

interface ObleasPorNumeroProps {
  lleva: boolean
  onHecho: (mensaje: string | null) => void
}

/** El número de cada oblea, no solo el saldo (§6.3): arranca en las disponibles, o en el estado que diga la dirección. */
export function ObleasPorNumero({ lleva, onHecho }: ObleasPorNumeroProps) {
  const [direccion] = useSearchParams()
  const [estado, setEstado] = useState(direccion.get('estado') ?? 'disponible')
  const [tipo, setTipo] = useState('')
  const [buscar, setBuscar] = useState('')
  const [pagina, setPagina] = useState(1)
  const [perdida, setPerdida] = useState<Oblea | null>(null)
  const [denuncia, setDenuncia] = useState<Oblea | null>(null)
  const obleas = useObleas({ estado, tipo, buscar: useDebounced(buscar.trim()) }, pagina)
  const filas = obleas.data?.items ?? []
  const terminar = (mensaje: string | null) => {
    setPerdida(null)
    setDenuncia(null)
    onHecho(mensaje)
  }

  return (
    <section className="tramite-panel" aria-label="Obleas por número">
      <h2>Obleas por número</h2>
      <div className="screen__filters">
        <TextField
          label="Número de oblea"
          type="search"
          autoComplete="off"
          maxLength={40}
          value={buscar}
          onChange={(event) => {
            setPagina(1)
            setBuscar(event.target.value)
          }}
        />
        <SelectField
          label="Estado"
          placeholder="Todas"
          options={ESTADOS_DE_OBLEA}
          value={estado}
          onChange={(event) => {
            setPagina(1)
            setEstado(event.target.value)
          }}
        />
        <SelectField
          label="Tipo"
          placeholder="Todos"
          options={TIPOS_DE_OBLEA.map((value) => ({ value, label: NOMBRE_DEL_TIPO[value] }))}
          value={tipo}
          onChange={(event) => {
            setPagina(1)
            setTipo(event.target.value)
          }}
        />
      </div>
      <FormMessage message={obleas.error?.message} />
      {obleas.isPending ? <LoadingState label="Cargando las obleas…" /> : null}
      {obleas.isSuccess && filas.length === 0 ? (
        <EmptyState title="No hay obleas con esos filtros" />
      ) : null}
      {filas.length === 0 ? null : (
        <ObleasTabla
          obleas={filas}
          onPerdida={lleva ? setPerdida : null}
          onDenuncia={lleva ? setDenuncia : null}
        />
      )}
      <Pagination page={pagina} lastPage={obleas.data?.lastPage ?? 1} onChange={setPagina} />
      {perdida === null ? null : (
        <PerdidaDialog
          oblea={perdida}
          onHecho={terminar}
          onClose={() => {
            setPerdida(null)
          }}
        />
      )}
      {denuncia === null ? null : (
        <DenunciaDialog
          oblea={denuncia}
          onHecho={terminar}
          onClose={() => {
            setDenuncia(null)
          }}
        />
      )}
    </section>
  )
}
