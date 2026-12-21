import { useEffect, useRef } from 'react'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import { useDictado } from './useDictado'

interface CampoConDictadoProps {
  label: string
  value: string
  maxLength: number
  onChange: (texto: string) => void
}

/** Un texto que se puede decir en vez de escribir. Si el navegador no escucha, es un campo común. */
export function CampoConDictado({ label, value, maxLength, onChange }: CampoConDictadoProps) {
  const texto = useRef(value)
  useEffect(() => {
    texto.current = value
  }, [value])
  const { disponible, escuchando, problema, alternar } = useDictado((frase) => {
    const sumado = `${texto.current.trimEnd()} ${frase}`.trimStart().slice(0, maxLength)
    texto.current = sumado
    onChange(sumado)
  })
  return (
    <>
      <TextAreaField
        label={label}
        rows={3}
        maxLength={maxLength}
        value={value}
        onChange={(event) => {
          onChange(event.target.value)
        }}
      />
      {disponible ? (
        <Button
          className="button--large button--block"
          aria-pressed={escuchando}
          onClick={alternar}
        >
          {escuchando ? 'Escuchando… tocá para terminar' : 'Dictar el comentario'}
        </Button>
      ) : null}
      <FormMessage message={problema} />
    </>
  )
}
