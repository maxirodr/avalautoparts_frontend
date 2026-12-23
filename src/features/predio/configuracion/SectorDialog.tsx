import { z } from 'zod'
import { comoTexto, enteroOpcional } from '@/shared/forms/entero'
import { useZodForm } from '@/shared/forms/useZodForm'
import { FormDialog } from '@/shared/ui/FormDialog'
import { TextField } from '@/shared/ui/TextField'
import type { Sector, Zona } from '../api/configuracionApi'
import { EnUso } from '@/shared/ui/EnUso'
import { nombreDelSector } from './nombreDelSector'
import { useGuardar } from './useGuardar'

const schemaPara = (provisorio: boolean, esNuevo: boolean) =>
  z.object({
    numero: enteroOpcional.refine((n) => provisorio || n !== null, 'Indicá el número del sector.'),
    nombre: z
      .string()
      .trim()
      .max(40, 'Hasta 40 letras.')
      .refine((texto) => !provisorio || texto !== '', 'Poné un nombre, por ejemplo «Descarga».'),
    tope: enteroOpcional.refine(
      (n) => provisorio || esNuevo || n !== null,
      'Indicá el tope de vehículos del sector.',
    ),
    activo: z.boolean(),
  })

interface SectorDialogProps {
  zona: Zona
  sector: Sector | null
  /** La descarga: un lugar de paso, sin tope, para bajar el vehículo antes de llevarlo a su sector. */
  provisorio: boolean
  onClose: () => void
}

export function SectorDialog({ zona, sector, provisorio, onClose }: SectorDialogProps) {
  const form = useZodForm(schemaPara(provisorio, sector === null), {
    defaultValues: {
      numero: comoTexto(sector?.numero ?? null),
      nombre: sector?.nombre ?? '',
      tope: comoTexto(sector?.tope ?? null),
      activo: sector?.activo ?? true,
    },
  })
  const { errors } = form.formState
  const { guardar, isPending } = useGuardar(form.setError, ['numero', 'nombre', 'tope'], onClose)
  const titulo = provisorio ? 'Nueva ubicación provisoria' : `Nuevo sector de la zona ${zona.letra}`
  return (
    <FormDialog
      title={sector === null ? titulo : `Editar ${nombreDelSector(zona, sector)}`}
      {...(provisorio ? { description: 'Es un lugar de paso: no tiene tope.' } : {})}
      error={errors.root?.server?.message}
      pending={isPending}
      onClose={onClose}
      onSubmit={form.handleSubmit(({ numero, nombre, tope, activo }) => {
        guardar({
          method: sector === null ? 'POST' : 'PUT',
          path:
            sector === null
              ? `/predio/zonas/${encodeURIComponent(zona.uuid)}/sectores`
              : `/predio/sectores/${encodeURIComponent(sector.uuid)}`,
          body: {
            es_provisorio: provisorio,
            nombre: nombre === '' ? null : nombre,
            activo,
            numero: provisorio ? (sector?.numero ?? null) : numero,
            ...(provisorio ? { tope: sector?.tope ?? null } : tope === null ? {} : { tope }),
          },
        })
      })}
    >
      {provisorio ? (
        <TextField label="Nombre" error={errors.nombre?.message} {...form.register('nombre')} />
      ) : (
        <>
          <TextField
            label="Número"
            inputMode="numeric"
            error={errors.numero?.message}
            {...form.register('numero')}
          />
          <TextField
            label="Tope de vehículos"
            inputMode="numeric"
            hint={
              sector === null
                ? 'En blanco se carga con un valor inicial, que después se edita.'
                : undefined
            }
            error={errors.tope?.message}
            {...form.register('tope')}
          />
        </>
      )}
      {sector === null ? null : <EnUso {...form.register('activo')} />}
    </FormDialog>
  )
}
