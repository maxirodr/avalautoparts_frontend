import { useEffect, useRef, useState } from 'react'
import { reconocimientoDelNavegador, type Reconocimiento } from './reconocimiento'

const SIN_PERMISO = 'El celular no deja usar el micrófono. Habilitalo, o escribilo.'
const NO_SE_ESCUCHO = 'No se entendió. Probá de nuevo, escribilo o sacá una foto.'

/** Convierte en texto lo que se dice (§4). Cada frase terminada llega por `onFrase`. */
export function useDictado(onFrase: (frase: string) => void) {
  const [escuchando, setEscuchando] = useState(false)
  const [problema, setProblema] = useState<string>()
  const enCurso = useRef<Reconocimiento | null>(null)

  useEffect(
    () => () => {
      enCurso.current?.abort()
    },
    [],
  )

  const empezar = () => {
    const Constructor = reconocimientoDelNavegador()
    if (Constructor === undefined) return
    const reconocimiento = new Constructor()
    reconocimiento.lang = 'es-AR'
    reconocimiento.continuous = true
    reconocimiento.interimResults = false
    reconocimiento.onresult = ({ resultIndex, results }) => {
      for (const resultado of [...results].slice(resultIndex)) {
        const frase = resultado[0]?.transcript.trim() ?? ''
        if (resultado.isFinal && frase !== '') onFrase(frase)
      }
    }
    reconocimiento.onerror = ({ error }) => {
      if (error === 'aborted') return
      setProblema(error === 'not-allowed' ? SIN_PERMISO : NO_SE_ESCUCHO)
    }
    reconocimiento.onend = () => {
      enCurso.current = null
      setEscuchando(false)
    }
    enCurso.current = reconocimiento
    setProblema(undefined)
    setEscuchando(true)
    reconocimiento.start()
  }

  return {
    disponible: reconocimientoDelNavegador() !== undefined,
    escuchando,
    problema,
    alternar: () => {
      if (escuchando) enCurso.current?.stop()
      else empezar()
    },
  }
}
