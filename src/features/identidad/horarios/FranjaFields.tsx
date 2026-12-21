import { Button } from '@/shared/ui/Button'
import { CheckboxGroup } from '@/shared/ui/CheckboxGroup'
import { TextField } from '@/shared/ui/TextField'
import { DIAS } from './franjas'
import type { Franja } from './horariosApi'

interface FranjaFieldsProps {
  numero: number
  franja: Franja
  error: string | null
  onChange: (franja: Franja) => void
  /** Sin esto no se puede quitar: es la única. */
  onQuitar: (() => void) | null
}

export function FranjaFields({ numero, franja, error, onChange, onQuitar }: FranjaFieldsProps) {
  return (
    <div className="franja" role="group" aria-label={`Franja ${numero}`}>
      <CheckboxGroup
        legend="Días"
        options={DIAS}
        value={franja.dias.map(String)}
        onChange={(dias) => {
          onChange({ ...franja, dias: dias.map(Number).sort((a, b) => a - b) })
        }}
      />
      <div className="franja__horas">
        <TextField
          label="Desde"
          autoComplete="off"
          maxLength={5}
          value={franja.desde}
          onChange={(event) => {
            onChange({ ...franja, desde: event.target.value.trim() })
          }}
        />
        <TextField
          label="Hasta"
          autoComplete="off"
          maxLength={5}
          value={franja.hasta}
          onChange={(event) => {
            onChange({ ...franja, hasta: event.target.value.trim() })
          }}
        />
      </div>
      {error === null ? null : (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
      {onQuitar === null ? null : (
        <Button aria-label={`Quitar la franja ${numero}`} onClick={onQuitar}>
          Quitar esta franja
        </Button>
      )}
    </div>
  )
}
