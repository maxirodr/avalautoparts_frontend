import { Link } from 'react-router'
import type { Consulta } from '../api/consultasApi'
import { rutaDeConsulta } from '../rutasDeOrdenes'
import { dondeEsta, haceCuanto, nombreDeLaPieza } from '../textos'

/** Las consultas de los vendedores que esperan respuesta: se abren de un toque para ir a ver la pieza. */
export function ConsultasPorResponder({ consultas }: { consultas: readonly Consulta[] }) {
  if (consultas.length === 0) return null
  return (
    <section aria-label="Consultas por responder">
      <h2 className="trabajo__titulo">Consultas por responder</h2>
      <ul className="ordenes-lista">
        {consultas.map((consulta) => {
          const pieza = nombreDeLaPieza(consulta.pieza)
          const rp = consulta.vehiculo?.rp ?? null
          return (
            <li key={consulta.uuid} aria-label={pieza}>
              <Link
                className="ordenes-tarjeta ordenes-tarjeta--enlace"
                to={rutaDeConsulta(consulta.uuid)}
              >
                <span className="trabajo-orden__titulo">
                  {rp === null ? null : <strong className="ordenes-rp">RP {rp}</strong>}
                  <strong className="trabajo-orden__pieza">{pieza}</strong>
                </span>
                <span className="trabajo-orden__donde">
                  {dondeEsta(consulta.vehiculo, consulta.ubicacion)}
                </span>
                {consulta.pregunta === null ? null : <span>«{consulta.pregunta}»</span>}
                <span className="ordenes-donde">
                  {consulta.vendedor === null ? '' : `${consulta.vendedor.nombre} · `}
                  hace {haceCuanto(consulta.creada_at)}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
