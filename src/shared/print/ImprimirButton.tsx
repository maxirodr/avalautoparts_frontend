import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '@/shared/ui/Button'
import './print.css'

interface ImprimirButtonProps {
  label: string
  /** La hoja, como sale en el papel. Solo existe mientras se imprime. */
  hoja: ReactNode
}

/** Abre la impresión del navegador con la hoja sola: ni el menú ni la pantalla salen en el papel. */
export function ImprimirButton({ label, hoja }: ImprimirButtonProps) {
  const [imprimiendo, setImprimiendo] = useState(false)

  useEffect(() => {
    if (!imprimiendo) return
    const terminar = () => {
      setImprimiendo(false)
    }
    window.addEventListener('afterprint', terminar)
    window.print()
    return () => {
      window.removeEventListener('afterprint', terminar)
    }
  }, [imprimiendo])

  return (
    <>
      <Button
        onClick={() => {
          setImprimiendo(true)
        }}
      >
        {label}
      </Button>
      {imprimiendo ? createPortal(<article className="hoja">{hoja}</article>, document.body) : null}
    </>
  )
}
