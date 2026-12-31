import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useCanAny } from '@/app/permissions/PermissionsContext'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { Tabs, type Tab } from '@/shared/ui/Tabs'
import { ListaDeCompactacion, type QueLista } from './ListaDeCompactacion'
import { PERMISOS_QUE_VEN_CANDIDATOS } from './permisosDeCompactacion'
import './compactacion.css'

const CANDIDATOS: Tab<QueLista> = { value: 'candidatos', label: 'Candidatos' }
const MARCADOS: readonly Tab<QueLista>[] = [
  { value: 'marcada', label: 'Listos para compactar' },
  { value: 'esperando_autorizacion', label: 'Esperando autorización' },
  { value: 'retirada', label: 'Ya se los llevaron' },
  { value: 'no_autorizada', label: 'No autorizados' },
]

/**
 * La compactación (§6.4): se elige de la lista de candidatos, se marca «listo para compactar» y, cuando se
 * lo llevan, se registra el retiro. El lugar queda libre recién con el retiro.
 */
export function CompactacionPage() {
  const veCandidatos = useCanAny(PERMISOS_QUE_VEN_CANDIDATOS)
  const [parametros] = useSearchParams()
  const pedida = MARCADOS.find(({ value }) => value === parametros.get('ver'))?.value
  const [cuales, setCuales] = useState<QueLista>(
    pedida ?? (veCandidatos ? 'candidatos' : 'marcada'),
  )
  const [aviso, setAviso] = useState<string | null>(null)
  return (
    <Screen
      title="Compactación"
      lead={
        veCandidatos
          ? 'Elegí el vehículo, mirá su detalle y marcalo listo para compactar. Sigue ocupando su lugar hasta que se registra que se lo llevaron.'
          : 'Los vehículos listos para compactar. Cuando se los llevan, registralo acá: recién ahí su lugar queda libre.'
      }
    >
      <FormMessage tone="success" message={aviso} />
      <Tabs
        label="Qué vehículos ver"
        tabs={veCandidatos ? [CANDIDATOS, ...MARCADOS] : MARCADOS}
        value={cuales}
        onChange={(valor) => {
          setCuales(valor)
          setAviso(null)
        }}
      >
        <ListaDeCompactacion key={cuales} cuales={cuales} onAviso={setAviso} />
      </Tabs>
    </Screen>
  )
}
