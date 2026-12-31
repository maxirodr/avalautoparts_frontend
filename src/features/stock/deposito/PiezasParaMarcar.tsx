import { DatosDeLaPieza, type PiezaALaVista } from './DatosDeLaPieza'

interface PiezasParaMarcarProps<TPieza extends PiezaALaVista> {
  label: string
  piezas: readonly TPieza[]
  marcadas: ReadonlySet<string>
  /** Sin él, la lista solo se mira. */
  onMarcar?: ((uuid: string, marcada: boolean) => void) | undefined
  /** Las que ya no se pueden marcar (ya recibidas, por ejemplo), con el porqué. */
  yaEsta?: (pieza: TPieza) => string | null
}

/** Una pieza por renglón, con su casillero grande para marcarla con guantes. */
export function PiezasParaMarcar<TPieza extends PiezaALaVista>(
  props: PiezasParaMarcarProps<TPieza>,
) {
  const { label, piezas, marcadas, onMarcar, yaEsta = () => null } = props
  return (
    <ul className="piezas-de-deposito" aria-label={label}>
      {piezas.map((pieza) => {
        const motivo = yaEsta(pieza)
        return (
          <li key={pieza.uuid} aria-label={pieza.nombre}>
            {onMarcar === undefined || motivo !== null ? (
              <div className="piezas-de-deposito__fila">
                <DatosDeLaPieza pieza={pieza} />
                {motivo === null ? null : <span className="chip chip--success">{motivo}</span>}
              </div>
            ) : (
              <label className="piezas-de-deposito__fila piezas-de-deposito__fila--marcable">
                <input
                  type="checkbox"
                  aria-label={`Marcar ${pieza.nombre}`}
                  checked={marcadas.has(pieza.uuid)}
                  onChange={(event) => {
                    onMarcar(pieza.uuid, event.target.checked)
                  }}
                />
                <DatosDeLaPieza pieza={pieza} />
              </label>
            )}
          </li>
        )
      })}
    </ul>
  )
}
