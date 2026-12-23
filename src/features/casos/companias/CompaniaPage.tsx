import { useCan, useCanAny } from '@/app/permissions/PermissionsContext'
import { useState } from 'react'
import { useParams } from 'react-router'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { useAvisoDePantalla } from '../componentes/avisoDePantalla'
import { Datos } from '../componentes/Datos'
import { useCompania } from '../useCasos'
import { CompaniaDialog } from './CompaniaDialog'
import { etiquetaDelCosto } from './costoDel04c'
import { EnviosDeLaCompania } from './EnviosDeLaCompania'
import { QuienRecibeCadaAviso } from './QuienRecibeCadaAviso'
import { Tramitadores } from './Tramitadores'
import '../casos.css'

export function CompaniaPage() {
  const { uuid = '' } = useParams()
  const compania = useCompania(uuid)
  const edita = useCan('casos.companias')
  const veLosAvisos = useCanAny(['casos.companias', 'avisos.consultar'])
  const llegada = useAvisoDePantalla()
  const [editando, setEditando] = useState(false)
  const [guardado, setGuardado] = useState<string | null>(null)

  if (compania.isPending) return <LoadingState label="Cargando la compañía…" />
  if (compania.isError) {
    return <QueryProblem error={compania.error} onRetry={() => void compania.refetch()} />
  }
  const { data } = compania

  return (
    <Screen
      title={data.razon_social}
      lead={data.activo ? 'Compañía' : 'Dada de baja: no se elige en casos nuevos'}
      actions={
        edita ? (
          <Button
            onClick={() => {
              setGuardado(null)
              setEditando(true)
            }}
          >
            Cambiar sus datos
          </Button>
        ) : undefined
      }
    >
      <FormMessage tone="success" message={guardado ?? llegada?.aviso} />
      <Datos
        items={[
          ['CUIT', data.cuit],
          ['Correos', (data.emails ?? []).join(', ')],
          ['Teléfono', data.telefono],
          ['Dirección', data.direccion],
          ['Sus 04C vienen', etiquetaDelCosto(data.costo_04c)],
        ]}
      />
      <Tramitadores edita={edita} compania={data} />
      {veLosAvisos ? <QuienRecibeCadaAviso compania={data.id} edita={edita} /> : null}
      <EnviosDeLaCompania compania={data.id} />
      {editando ? (
        <CompaniaDialog
          compania={data}
          onClose={() => {
            setEditando(false)
          }}
          onDone={(mensaje) => {
            setEditando(false)
            setGuardado(mensaje)
          }}
        />
      ) : null}
    </Screen>
  )
}
