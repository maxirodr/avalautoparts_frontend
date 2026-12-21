import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { personasQueryKey } from '../personas/usePersonas'
import { perfilQueryKey } from '../session/perfilQuery'
import { fetchAreas, guardarAdministradores } from './areasApi'
import { ElegirPersonas } from './ElegirPersonas'

const areasQueryKey = ['identidad', 'areas'] as const

interface AdministradoresDeAreaDialogProps {
  onClose: () => void
  onDone: (message: string) => void
}

/** El administrador general nombra a quienes administran cada área (§5.2). */
export function AdministradoresDeAreaDialog({ onClose, onDone }: AdministradoresDeAreaDialogProps) {
  const queryClient = useQueryClient()
  const areas = useQuery({
    queryKey: areasQueryKey,
    queryFn: async () => (await fetchAreas()).data,
  })
  const [areaUuid, setAreaUuid] = useState('')
  /** `null` = todavía no tocó nada: se muestran los que ya están. */
  const [elegidas, setElegidas] = useState<string[] | null>(null)
  const guardar = useMutation({
    mutationFn: (personas: string[]) => guardarAdministradores(areaUuid, personas),
    onSuccess: async ({ data, message }) => {
      queryClient.setQueryData(areasQueryKey, data)
      onDone(message ?? 'Se guardaron los administradores.')
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: personasQueryKey }),
        queryClient.invalidateQueries({ queryKey: perfilQueryKey }),
      ])
    },
  })
  const area = areas.data?.find(({ uuid }) => uuid === areaUuid)
  const seleccion = elegidas ?? area?.administradores.map(({ uuid }) => uuid) ?? []

  return (
    <Dialog
      title="Nombrar un administrador de área"
      description="Da de alta a la gente de su área y ajusta sus permisos. Solo ve y cambia lo de su área."
      onClose={onClose}
    >
      {areas.isPending ? <LoadingState label="Cargando las áreas…" /> : null}
      <FormMessage message={areas.error?.message} />
      {areas.data === undefined ? null : (
        <SelectField
          label="Área"
          placeholder="Elegí el área"
          value={areaUuid}
          options={areas.data
            .filter(({ activo }) => activo)
            .map(({ uuid, nombre }) => ({ value: uuid, label: nombre }))}
          onChange={(event) => {
            guardar.reset()
            setElegidas(null)
            setAreaUuid(event.target.value)
          }}
        />
      )}
      {area === undefined ? null : (
        <ElegirPersonas
          key={area.uuid}
          legend={`Quién administra ${area.nombre}`}
          yaElegidas={area.administradores}
          value={seleccion}
          onChange={setElegidas}
        />
      )}
      <FormMessage message={guardar.error?.message} />
      <div className="dialog__actions">
        <Button
          className="button--primary"
          disabled={area === undefined || elegidas === null || guardar.isPending}
          onClick={() => {
            guardar.mutate(seleccion)
          }}
        >
          {guardar.isPending ? 'Guardando…' : 'Guardar los administradores'}
        </Button>
      </div>
    </Dialog>
  )
}
