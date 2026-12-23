import { SideFilter } from '@/shared/ui/SideFilter'
import type { Cola, TotalesDeBandeja } from '../api/bandejaApi'
import { colaDe, GRUPOS_DE_COLAS, NOMBRE_DE_LA_COLA } from './colas'

interface ColasDeLaBandejaProps {
  cola: Cola
  totales: TotalesDeBandeja | undefined
  onChange: (cola: Cola) => void
}

export function ColasDeLaBandeja({ cola, totales, onChange }: ColasDeLaBandejaProps) {
  return (
    <div className="tramites-colas">
      {GRUPOS_DE_COLAS.map(({ titulo, colas }) => (
        <SideFilter
          key={titulo}
          title={titulo}
          value={colas.includes(cola) ? cola : null}
          onChange={(elegida) => {
            onChange(colaDe(elegida))
          }}
          options={colas.map((opcion) => ({
            value: opcion,
            label: NOMBRE_DE_LA_COLA[opcion],
            count: totales?.colas[opcion],
          }))}
        />
      ))}
    </div>
  )
}
