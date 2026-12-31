import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { fetchLugaresLibres } from '@/features/predio/api/predioApi'
import { ForbiddenError } from '@/shared/api/apiErrors'
import { nuevoUuid } from '@/shared/offline/uuid'
import { FormDialog } from '@/shared/ui/FormDialog'
import { SelectField, type SelectOption } from '@/shared/ui/SelectField'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { opcionesDeEstanteria } from '../deposito/estanterias'
import { CLAVE_DEPOSITOS } from '../deposito/useDepositoDeTrabajo'
import { fetchDepositos } from '../depositos/depositosApi'
import { ubicarParte, type Estructura, type LugarDeLaParte } from './partidoApi'
import { NOMBRE_DE_LA_PARTE } from './textos'

interface UbicarParteDialogProps {
  parte: Estructura
  onUbicada: (mensaje: string | null) => void
  onClose: () => void
}

const EN_SECTOR = 'sector:'
const EN_DEPOSITO = 'estanteria:'

function lugarElegido(valor: string): LugarDeLaParte | null {
  if (valor.startsWith(EN_SECTOR)) return { sector: valor.slice(EN_SECTOR.length) }
  if (valor.startsWith(EN_DEPOSITO)) return { estanteria: valor.slice(EN_DEPOSITO.length) }
  return null
}

/** Darle su lugar a una parte: un sector del predio o un lugar del depósito. Lo que tiene puesto se mueve con ella. */
export function UbicarParteDialog({ parte, onUbicada, onClose }: UbicarParteDialogProps) {
  const [uuid] = useState(() => nuevoUuid())
  const [valor, setValor] = useState('')
  const [falta, setFalta] = useState<string | undefined>()
  const predios = useQuery({
    queryKey: ['predio', 'lugares-libres'],
    queryFn: async () => (await fetchLugaresLibres()).data,
    retry: false,
  })
  const depositos = useQuery({
    queryKey: CLAVE_DEPOSITOS,
    queryFn: async () => (await fetchDepositos()).data,
  })
  const ubicar = useMutation({
    mutationFn: (lugar: LugarDeLaParte) => ubicarParte(parte.uuid, lugar, uuid),
    onSuccess: ({ message }) => {
      onUbicada(message)
    },
  })
  const sectores: SelectOption[] = (predios.data ?? []).flatMap(({ nombre, sectores: lista }) =>
    lista.map((sector) => ({
      value: `${EN_SECTOR}${sector.uuid}`,
      label: sector.lleno ? `${sector.etiqueta} · lleno` : sector.etiqueta,
      group: nombre,
    })),
  )
  const lugares: SelectOption[] = opcionesDeEstanteria(depositos.data ?? [], true).map(
    (opcion) => ({ ...opcion, value: `${EN_DEPOSITO}${opcion.value}` }),
  )
  // Quien no ve el predio la guarda igual en el depósito.
  const sinPredio = predios.error instanceof ForbiddenError
  const problema = [sinPredio ? null : predios.error, depositos.error].find((e) => e != null)
  const nombre = NOMBRE_DE_LA_PARTE[parte.tipo]
  return (
    <FormDialog
      title={`Ubicar: ${nombre} del RP ${parte.rp ?? '—'}`}
      description={`Hoy: ${parte.ubicacion}. Las piezas que tiene puestas se mueven con ${parte.tipo === 'chasis' ? 'él' : 'ella'}.`}
      error={falta ?? ubicar.error?.message ?? problema?.message}
      pending={ubicar.isPending}
      onClose={onClose}
      onSubmit={() => {
        const lugar = lugarElegido(valor)
        setFalta(lugar === null ? 'Elegí dónde queda.' : undefined)
        if (lugar !== null) ubicar.mutate(lugar)
        return Promise.resolve()
      }}
    >
      {predios.isPending || depositos.isPending ? <LoadingState /> : null}
      <SelectField
        label="Dónde queda"
        placeholder="Elegí el sector o el lugar del depósito"
        options={[...sectores, ...lugares]}
        value={valor}
        onChange={(event) => {
          setValor(event.target.value)
          setFalta(undefined)
        }}
      />
    </FormDialog>
  )
}
