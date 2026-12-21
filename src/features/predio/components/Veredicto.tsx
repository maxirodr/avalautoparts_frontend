import type { Vehiculo } from '../api/predioApi'

const PINTADO = { rp: 'Lleva pintado el RP.', patente: 'Lleva pintada la patente.' }

const unir = (datos: readonly (string | number | null)[], separador: string) =>
  datos.filter((dato) => dato !== null).join(separador)

/** Lo primero que ve el receptor: si está apto o no, y el RP en grande (C.3). */
export function Veredicto({ vehiculo }: { vehiculo: Vehiculo }) {
  const { apto, motivo_no_apto, rp, marca, modelo, version, anio, dominio, marca_fisica } = vehiculo
  return (
    <section className={`veredicto veredicto--${apto ? 'apto' : 'no-apto'}`}>
      <h2 className="veredicto__titulo">
        <span aria-hidden="true">{apto ? '✓ ' : '⚠ '}</span>
        {apto ? 'Apto para desarmar' : 'No apto para desarmar'}
      </h2>
      <div className="veredicto__cuerpo">
        <p className="veredicto__rp">
          <span>RP</span> <strong>{rp ?? '—'}</strong>
        </p>
        <div>
          <p className="veredicto__nombre">{unir([marca, modelo], ' ')}</p>
          <p>{unir([version, anio, dominio], ' · ')}</p>
          {marca_fisica === null ? null : <p>{PINTADO[marca_fisica]}</p>}
        </div>
      </div>
      {apto ? null : (
        <p className="veredicto__motivo">
          {motivo_no_apto === null ? null : <strong>{motivo_no_apto} </strong>}
          Se recibe y se ubica igual, separado: no entra al desarme.
        </p>
      )}
    </section>
  )
}
