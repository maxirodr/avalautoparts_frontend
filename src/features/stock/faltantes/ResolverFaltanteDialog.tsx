import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { FormDialog } from '@/shared/ui/FormDialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import { opcionesDeEstanteria } from '../deposito/estanterias'
import { CLAVE_DEPOSITOS } from '../deposito/useDepositoDeTrabajo'
import { CLAVE_DEPOSITO } from '../deposito/useRecibir'
import { fetchDepositos } from '../depositos/depositosApi'
import { RESOLUCIONES } from './faltante'
import { CLAVE_FALTANTES, resolverFaltante, type Faltante } from './faltantesApi'

const CORREGIR = 'ubicacion_corregida'
const esquema = z
  .object({
    resolucion: z.enum(['ubicacion_corregida', 'baja', 'aparecio'], 'Elegí qué se hizo.'),
    estanteria: z.string(),
    nota: z.string().trim().max(255, 'Hasta 255 letras.'),
  })
  .refine(({ resolucion, estanteria }) => resolucion !== CORREGIR || estanteria !== '', {
    path: ['estanteria'],
    error: 'Elegí la estantería donde está la pieza.',
  })

interface ResolverFaltanteDialogProps {
  faltante: Faltante
  onListo: (mensaje: string | null) => void
  onClose: () => void
}

/** Qué se hizo con la diferencia (§6.4): se corrige la ubicación, se da de baja del stock o apareció. */
export function ResolverFaltanteDialog({
  faltante,
  onListo,
  onClose,
}: ResolverFaltanteDialogProps) {
  const queryClient = useQueryClient()
  const form = useZodForm(esquema, { defaultValues: { estanteria: '', nota: '' } })
  const { errors } = form.formState
  const corrige = form.watch('resolucion') === CORREGIR
  const depositos = useQuery({
    queryKey: CLAVE_DEPOSITOS,
    queryFn: async () => (await fetchDepositos()).data,
    enabled: corrige,
  })
  const resolver = useMutation({
    mutationFn: ({ resolucion, estanteria, nota }: z.output<typeof esquema>) =>
      resolverFaltante(faltante.uuid, {
        resolucion,
        estanteria: resolucion === CORREGIR ? estanteria : null,
        nota: nota === '' ? null : nota,
      }),
    onSuccess: async ({ message }) => {
      await queryClient.invalidateQueries({ queryKey: CLAVE_FALTANTES })
      void queryClient.invalidateQueries({ queryKey: CLAVE_DEPOSITO })
      void queryClient.invalidateQueries({ queryKey: CLAVE_DEPOSITOS })
      onListo(message)
    },
    onError: (error) => {
      showServerError(error, form.setError, ['resolucion', 'estanteria', 'nota'])
    },
  })

  return (
    <FormDialog
      title="Resolver la diferencia"
      description={`${faltante.pieza.nombre} · ${faltante.pieza.identificacion}. El sistema decía: ${faltante.el_sistema_decia}.`}
      error={errors.root?.server?.message}
      pending={resolver.isPending}
      onClose={onClose}
      onSubmit={form.handleSubmit((datos) => {
        resolver.mutate(datos)
      })}
    >
      <SelectField
        label="Qué se hizo"
        placeholder="Elegí qué se hizo"
        options={RESOLUCIONES}
        error={errors.resolucion?.message}
        {...form.register('resolucion')}
      />
      {corrige ? (
        <>
          <SelectField
            label="Dónde está la pieza"
            placeholder={depositos.isPending ? 'Cargando las estanterías…' : 'Elegí la estantería'}
            options={opcionesDeEstanteria(depositos.data ?? [], true)}
            error={errors.estanteria?.message}
            {...form.register('estanteria')}
          />
          <FormMessage message={depositos.error?.message} />
        </>
      ) : null}
      <TextAreaField
        label="Nota (opcional)"
        rows={2}
        error={errors.nota?.message}
        {...form.register('nota')}
      />
    </FormDialog>
  )
}
