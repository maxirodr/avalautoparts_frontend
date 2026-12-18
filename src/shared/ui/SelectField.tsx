import { useId, type Ref, type SelectHTMLAttributes } from 'react'
import './field.css'

export interface SelectOption {
  value: string
  label: string
}

interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label: string
  options: readonly SelectOption[]
  /** Texto de la opción vacía; sin él no hay opción vacía. */
  placeholder?: string
  error?: string | undefined
  ref?: Ref<HTMLSelectElement>
}

export function SelectField({
  label,
  options,
  placeholder,
  error,
  className,
  ref,
  ...props
}: SelectFieldProps) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div className={className === undefined ? 'field' : `field ${className}`}>
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        ref={ref}
        className="field__control"
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={error === undefined ? undefined : errorId}
        {...props}
      >
        {placeholder === undefined ? null : <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error === undefined ? null : (
        <p id={errorId} className="field__error">
          {error}
        </p>
      )}
    </div>
  )
}
