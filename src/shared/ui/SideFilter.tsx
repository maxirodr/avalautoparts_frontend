import './sideFilter.css'

export interface SideFilterOption {
  value: string
  label: string
  count?: number | undefined
}

interface SideFilterProps {
  title: string
  options: readonly SideFilterOption[]
  /** El valor elegido; `null` si en este grupo no hay ninguno. */
  value: string | null
  onChange: (value: string) => void
}

/** Un grupo de filtros del costado, cada uno con su cantidad cuando el servidor la da. */
export function SideFilter({ title, options, value, onChange }: SideFilterProps) {
  return (
    <div className="side-filter" role="group" aria-label={title}>
      <p className="side-filter__title">{title}</p>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="side-filter__option"
          aria-pressed={option.value === value}
          onClick={() => {
            onChange(option.value)
          }}
        >
          <span>{option.label}</span>{' '}
          {option.count === undefined ? null : (
            <span className="side-filter__count">{option.count}</span>
          )}
        </button>
      ))}
    </div>
  )
}
