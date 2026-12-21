import { useEffect, useEffectEvent, useId, useRef, type ReactNode } from 'react'
import { Button } from './Button'
import './dialog.css'

interface DialogProps {
  title: string
  onClose: () => void
  children: ReactNode
  description?: string
  /** Lo que dice el botón de cerrar cuando ya no hay nada que cancelar. */
  closeLabel?: string
}

/**
 * Ventana emergente sobre la pantalla actual (§4: las cargas rápidas no hacen saltar de página).
 * Se cierra con Escape o con "Cancelar"; al abrir enfoca el primer campo.
 */
export function Dialog({
  title,
  onClose,
  children,
  description,
  closeLabel = 'Cancelar',
}: DialogProps) {
  const titleId = useId()
  const descriptionId = useId()
  const panelRef = useRef<HTMLDialogElement>(null)
  const closeLatest = useEffectEvent(() => {
    onClose()
  })

  useEffect(() => {
    const previouslyFocused = document.activeElement
    const firstField = panelRef.current?.querySelector<HTMLElement>(
      'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])',
    )
    firstField?.focus()
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeLatest()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus()
    }
  }, [])

  return (
    <div className="dialog-backdrop">
      <dialog
        ref={panelRef}
        open
        className="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description === undefined ? undefined : descriptionId}
      >
        <header className="dialog__header">
          <h2 id={titleId} className="dialog__title">
            {title}
          </h2>
          <Button className="button--link" onClick={onClose}>
            {closeLabel}
          </Button>
        </header>
        {description === undefined ? null : (
          <p id={descriptionId} className="dialog__description">
            {description}
          </p>
        )}
        {children}
      </dialog>
    </div>
  )
}
