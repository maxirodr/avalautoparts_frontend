import { Link } from 'react-router'
import { useCan, useCanAny } from '@/app/permissions/PermissionsContext'
import { PERMISOS_QUE_ABREN_EL_08 } from '@/features/casos08/permisosDeCasos08'
import { rutaDelExpediente } from '@/features/casos08/rutasDeCasos08'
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
  const veEl08 = useCanAny(PERMISOS_QUE_ABREN_EL_08)
  const es08 = caso.tipo_caso?.valor === 'formulario_08'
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
          {!porIdentificar && es08 && veEl08 ? (
            <Link className="button-link" to={rutaDelExpediente(caso.uuid)}>
              Ver su circuito del 08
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
