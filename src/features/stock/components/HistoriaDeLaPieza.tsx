import { cuando } from '@/shared/format/cuando'
import type { FichaDePieza } from '../api/stockApi'
import { CONSERVACION, HABILITACION, SITUACION } from '../mostrador/etiquetas'

const VALORES: ReadonlyMap<string, string> = new Map([
  ...Object.entries(SITUACION),
  ...Object.entries(CONSERVACION),
  ...Object.entries(HABILITACION),
  ['sugerida', 'A confirmar en el vehículo'],
  ['confirmada', 'Confirmada'],
  ['descartada', 'Descartada'],
])
const TEMAS: ReadonlyMap<string, string> = new Map([
  ['alta', 'Entró al stock'],
  ['conservacion', 'Estado'],
])

type Renglon = FichaDePieza['historia'][number]

function quePaso({ que, hacia }: Renglon): string {
  return [TEMAS.get(que), VALORES.get(hacia)].filter((parte) => parte !== undefined).join(': ')
}

/** Todo lo que le pasó, con quién lo hizo y cuándo, de lo último a lo primero (C.4). */
export function HistoriaDeLaPieza({ historia }: { historia: readonly Renglon[] }) {
  return (
    <section aria-label="Su historia">
      <h2>Su historia</h2>
      {historia.length === 0 ? <p>Todavía no tuvo movimientos.</p> : null}
      <ol className="ficha__historia">
        {historia.map((renglon) => (
          <li key={`${renglon.que}-${renglon.cuando}-${renglon.hacia}`}>
            <span>{cuando(renglon.cuando)}</span>
            <div>
              <strong>{quePaso(renglon)}</strong>
              {renglon.motivo === null ? null : <p>{renglon.motivo}</p>}
              <p>{renglon.quien ?? 'El sistema'}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
