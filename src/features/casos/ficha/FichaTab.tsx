import { Link } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { rutaDeCompletar, rutaDeEditar } from '../rutasDeCasos'
import { AccionesDelCaso } from './AccionesDelCaso'
import { DatosDelCaso } from './DatosDelCaso'
import { LoQueFalta } from './LoQueFalta'
import { Movimientos } from './Movimientos'
import { PasoAPaso } from './PasoAPaso'
import { useCasoAbierto } from './useCasoAbierto'

/** La ficha: los datos, el paso a paso del trámite y lo que falta para poder cerrar el caso. */
export function FichaTab() {
  const caso = useCasoAbierto()
  const completa = useCan('casos.crear')
  const corrige = useCan('casos.editar')
  const porIdentificar = caso.estado.valor === 'por_identificar'

  return (
    <div className="casos-ficha">
      <div className="screen__main">
        <DatosDelCaso caso={caso} />
        <div className="screen__actions">
          {porIdentificar && completa ? (
            <Link className="button-link button-link--primary" to={rutaDeCompletar(caso.uuid)}>
              Completar el caso
            </Link>
          ) : null}
          {!porIdentificar && corrige ? (
            <Link className="button-link" to={rutaDeEditar(caso.uuid)}>
              Corregir los datos
            </Link>
          ) : null}
        </div>
        <AccionesDelCaso caso={caso} />
        <PasoAPaso caso={caso} />
      </div>
      <div className="screen__main">
        <LoQueFalta faltantes={caso.documentos_faltantes} />
        <Movimientos movimientos={caso.movimientos} />
      </div>
    </div>
  )
}
