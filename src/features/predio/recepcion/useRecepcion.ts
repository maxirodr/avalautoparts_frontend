import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useDraftOwner, useDraftRef } from '@/shared/forms/draftRef'
import { clearDraft, loadDraft } from '@/shared/forms/draftStorage'
import { useDraftAutosave } from '@/shared/forms/useDraftAutosave'
import {
  confirmarDependientes,
  descartarEnvio,
  encolar,
  soltarEnCurso,
} from '@/shared/offline/cola'
import {
  cargaNueva,
  cargaSchema,
  envioDeRecepcion,
  VERSION_DE_LA_CARGA,
  type CargaDeRecepcion,
} from './cargaDeRecepcion'

/**
 * Una recepción de punta a punta. Lo que se carga queda en el equipo a cada paso; al darla por
 * recibida pasa a la cola, que la envía cuando hay señal. `aCorregir` es una que se rechazó.
 */
export function useRecepcion(aCorregir: CargaDeRecepcion | null) {
  const userId = useDraftOwner() ?? ''
  const esNueva = aCorregir === null
  const queryClient = useQueryClient()
  const ref = useDraftRef('recepcion', 'nueva')
  const [carga, setCarga] = useState<CargaDeRecepcion>(() => {
    if (aCorregir !== null) return { ...aCorregir, paso: 1 }
    const defaults = cargaNueva()
    return ref === null
      ? defaults
      : loadDraft(ref, { version: VERSION_DE_LA_CARGA, defaults, schema: cargaSchema })
  })
  const [recibida, setRecibida] = useState<CargaDeRecepcion | null>(null)
  const empezada = carga.vehiculo !== null || carga.porIdentificar
  useDraftAutosave(ref, carga, {
    version: VERSION_DE_LA_CARGA,
    delayMs: 200,
    // Es de este celular, como sus fotos: no hace falta la copia en el servidor.
    serverIntervalMs: 0,
    enabled: aCorregir === null && recibida === null && empezada,
  })

  const [uuidInicial] = useState(carga.uuid)
  useEffect(() => {
    if (esNueva) void soltarEnCurso(userId, uuidInicial)
  }, [esNueva, userId, uuidInicial])

  const cambiar = (cambios: Partial<CargaDeRecepcion>) => {
    setCarga((actual) => ({ ...actual, ...cambios }))
  }
  const olvidarBorrador = () => {
    if (ref !== null && esNueva) clearDraft(ref)
  }

  const confirmar = useMutation({
    mutationFn: async () => {
      await encolar(envioDeRecepcion(carga, userId, new Date().toISOString()))
      await confirmarDependientes(userId, carga.uuid)
      // El cartel de «recibido» lee la cola: que ya la vea con esta carga adentro.
      await queryClient.invalidateQueries({ queryKey: ['envios-locales'] })
    },
    onSuccess: () => {
      setRecibida(carga)
      olvidarBorrador()
    },
  })

  const empezarDeNuevo = async () => {
    // Las fotos de una recepción que no se confirmó se van con ella.
    if (recibida === null && esNueva) await descartarEnvio(userId, carga.uuid)
    olvidarBorrador()
    setCarga(cargaNueva())
    setRecibida(null)
  }

  return { carga, cambiar, confirmar, recibida, empezarDeNuevo }
}
