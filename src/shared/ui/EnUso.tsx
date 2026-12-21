import type { InputHTMLAttributes, Ref } from 'react'

interface EnUsoProps extends InputHTMLAttributes<HTMLInputElement> {
  ref?: Ref<HTMLInputElement>
}

/** Lo que se deja de usar no se borra: conserva su historia y deja de ofrecerse. */
export function EnUso({ ref, ...props }: EnUsoProps) {
  return (
    <label className="checkbox-field">
      <input type="checkbox" ref={ref} {...props} />
      En uso
    </label>
  )
}
