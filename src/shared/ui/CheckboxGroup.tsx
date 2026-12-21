import './field.css'

export interface CheckboxOption {
  value: string
  label: string
  disabled?: boolean
}

interface CheckboxGroupProps {
  legend: string
  options: readonly CheckboxOption[]
  value: readonly string[]
  /** Recibe la lista completa; lo recién marcado va al final (el orden de lo elegido se conserva). */
  onChange: (value: string[], toggled: string) => void
  disabled?: boolean
  hint?: string
  error?: string | undefined
}

/** Varios casilleros de una misma pregunta, cada uno con su alto táctil. */
export function CheckboxGroup(props: CheckboxGroupProps) {
  const { legend, options, value, onChange, disabled = false, hint, error } = props
  return (
    <fieldset className="checkbox-group" disabled={disabled}>
      <legend className="field__label">{legend}</legend>
      {hint === undefined ? null : <p className="field__hint">{hint}</p>}
      <div className="checkbox-group__options">
        {options.map((option) => (
          <label key={option.value} className="checkbox-field">
            <input
              type="checkbox"
              checked={value.includes(option.value)}
              disabled={option.disabled === true}
              onChange={(event) => {
                const others = value.filter((item) => item !== option.value)
                onChange(event.target.checked ? [...others, option.value] : others, option.value)
              }}
            />
            {option.label}
          </label>
        ))}
      </div>
      {error === undefined ? null : <p className="field__error">{error}</p>}
    </fieldset>
  )
}
