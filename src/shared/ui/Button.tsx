import type { ButtonHTMLAttributes } from 'react'
import './button.css'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>

/** Botón base: siempre cumple el tamaño táctil mínimo (uso con guantes). */
export function Button({ type = 'button', className, ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={className === undefined ? 'button' : `button ${className}`}
      {...props}
    />
  )
}
