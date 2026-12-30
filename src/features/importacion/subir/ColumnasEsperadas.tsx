import { Chip } from '@/shared/ui/Chip'
import type { TipoDePlanilla } from '../api/corridasApi'

/** Las columnas que lee la planilla elegida: las obligatorias, marcadas. */
export function ColumnasEsperadas({ tipo }: { tipo: TipoDePlanilla }) {
  return (
    <section aria-label="Columnas que espera la planilla">
      <h3>Columnas que espera «{tipo.nombre}»</h3>
      <p>Los nombres de las columnas tienen que estar en la primera fila. Las demás se ignoran.</p>
      <ul className="importacion-columnas">
        {tipo.columnas.map(({ nombre, obligatoria }) => (
          <li key={nombre}>
            {obligatoria ? (
              <Chip tone="warning">{nombre} · obligatoria</Chip>
            ) : (
              <Chip tone="muted">{nombre}</Chip>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
