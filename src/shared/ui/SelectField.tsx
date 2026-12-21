import { useId, type Ref, type SelectHTMLAttributes } from 'react'
import './field.css'

export interface SelectOption {
  value: string
  label: string
  /** Las opciones del mismo grupo van juntas bajo su título. */
  group?: string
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
        {[...new Set(options.map(({ group }) => group))].map((group) => {
          const items = options.filter((option) => option.group === group)
          return group === undefined ? (
            <Options key="" items={items} />
          ) : (
            <optgroup key={group} label={group}>
              <Options items={items} />
            </optgroup>
          )
        })}
      </select>
      {error === undefined ? null : (
        <p id={errorId} className="field__error">
          {error}
        </p>
      )}
    </div>
  )
}

function Options({ items }: { items: readonly SelectOption[] }) {
  return items.map(({ value, label }) => (
    <option key={value} value={value}>
      {label}
    </option>
  ))
}
