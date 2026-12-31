import { fecha } from '@/shared/format/fecha'
import { estadoDeLaLinea } from './remito'
import type { Remito } from './remitosApi'

/** El remito interno en papel: acompaña a las piezas en la camioneta y se firma al despachar y al recibir. */
export function HojaDelRemito({ remito }: { remito: Remito }) {
  return (
    <>
      <header className="hoja__cabecera">
        <h1>Remito interno</h1>
        <span className="hoja__numero">{remito.etiqueta}</span>
      </header>
      <p>
        {`${fecha(remito.fecha)} · Sale de ${remito.origen} · Va a ${remito.destino}`}
        {remito.despacha === null ? null : ` · Despacha ${remito.despacha}`}
      </p>
      <table>
        <thead>
          <tr>
            <th>Pieza</th>
            <th>Vehículo</th>
            <th>Oblea / identificación</th>
            <th>Estado</th>
            <th>Sale de</th>
            <th>Llegó</th>
          </tr>
        </thead>
        <tbody>
          {remito.lineas.map((linea) => (
            <tr key={linea.pieza_uuid}>
              <td>{linea.nombre}</td>
              <td>
                {[linea.rp === null ? null : `RP ${String(linea.rp)}`, linea.vehiculo]
                  .filter((parte) => parte !== null)
                  .join(' · ')}
              </td>
              <td>
                {linea.con_documentacion
                  ? linea.identificacion
                  : `${linea.identificacion} · sin documentación`}
              </td>
              <td>{estadoDeLaLinea(linea) ?? ''}</td>
              <td>{linea.origen_texto}</td>
              <td>{linea.recibida === null ? '' : linea.recibida ? 'Sí' : 'No'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="hoja__firmas">
        <span>Despacha</span>
        <span>Recibe</span>
      </div>
    </>
  )
}
