import { useQuery } from '@tanstack/react-query'
import { FormMessage } from '@/shared/ui/FormMessage'
import { CLAVE_FALTANTES, fetchResumenDeFaltantes } from './faltantesApi'

/** Los cuatro números del control: cuántas diferencias, cuántas esperan, cuántas se resolvieron y cuántas traen foto. */
export function ResumenDeFaltantes() {
  const resumen = useQuery({
    queryKey: [...CLAVE_FALTANTES, 'resumen'],
    queryFn: async () => (await fetchResumenDeFaltantes()).data,
  })
  if (resumen.isError) return <FormMessage message={resumen.error.message} />
  if (resumen.data === undefined) return null
  const { dias, registradas, esperando_aprobacion, resueltas, con_foto } = resumen.data
  const numeros: readonly [string, number, string][] = [
    ['Diferencias registradas', registradas, `en los últimos ${String(dias)} días`],
    ['Esperando aprobación', esperando_aprobacion, 'nacen del rechazo de una orden'],
    ['Ya resueltas', resueltas, 'ubicación corregida, baja del stock o apareció'],
    ['Con foto adjunta', con_foto, 'quien la buscó la registró en el momento'],
  ]
  return (
    <dl className="faltantes__resumen" aria-label="Resumen del control">
      {numeros.map(([titulo, numero, aclaracion]) => (
        <div key={titulo}>
          <dt>{titulo}</dt>
          <dd>
            <strong>{numero}</strong>
            <span>{aclaracion}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
}
