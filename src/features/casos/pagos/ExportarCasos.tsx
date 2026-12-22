import { useMutation } from '@tanstack/react-query'
import { Button } from '@/shared/ui/Button'
import type { FiltrosDeCasos } from '../api/casosApi'
import { exportarCasos } from '../api/pagosApi'

/** El listado con costos y facturas, en Excel, con los filtros que están puestos. */
export function ExportarCasos({ filtros }: { filtros: FiltrosDeCasos }) {
  const exportar = useMutation({ mutationFn: exportarCasos })
  return (
    <>
      <Button
        disabled={exportar.isPending}
        onClick={() => {
          exportar.mutate(filtros)
        }}
      >
        {exportar.isPending ? 'Exportando…' : 'Exportar a Excel'}
      </Button>
      {exportar.isError ? <span role="alert">{exportar.error.message}</span> : null}
    </>
  )
}
