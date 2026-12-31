import type { UseFormRegisterReturn } from 'react-hook-form'

interface ClienteEsperandoProps {
  /** Cuántas marcas tiene usadas este vendedor y cuál es su límite: lo cuenta el servidor. */
  usadas: number
  limite: number
  campo: UseFormRegisterReturn
}

/** La marca «cliente esperando» (§6.5): el equipo la ve primera, con un límite por vendedor. */
export function ClienteEsperando({ usadas, limite, campo }: ClienteEsperandoProps) {
  return (
    <fieldset className="ordenes-urgente">
      <legend className="ordenes-etiqueta">Prioridad</legend>
      <label className="checkbox-field">
        <input type="checkbox" {...campo} />
        <strong>Cliente esperando</strong>
      </label>
      <p>Marcada, el equipo la ve primera en la lista del día.</p>
      <p className="ordenes-urgente__cuenta" aria-label="Marcas usadas">
        <strong>{usadas}</strong> de {limite} <span>marcas usadas</span>
      </p>
      <p>
        Pasar el límite pide la autorización de un superior: mientras tanto la orden sale como
        normal, y queda registrado.
      </p>
    </fieldset>
  )
}
