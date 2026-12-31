import { Link } from 'react-router'
import { rutaDeAutorizacion } from '@/features/identidad/session/navegacionDeSesion'
import { cuando } from '@/shared/format/cuando'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { DE_DONDE_SALE, queSeHizo } from './faltante'
import type { Faltante } from './faltantesApi'

interface FaltanteEnListaProps {
  faltante: Faltante
  /** Sin él, la diferencia solo se mira. */
  onResolver?: (() => void) | undefined
}

/** Una diferencia: qué pieza, dónde decía el sistema que estaba, el motivo, quién la cargó y qué se hizo. */
export function FaltanteEnLista({ faltante, onResolver }: FaltanteEnListaProps) {
  const { pieza } = faltante
  const hecho = queSeHizo(faltante)
  return (
    <li aria-label={pieza.nombre}>
      <article className="faltante">
        <header className="faltante__cabecera">
          <span className="faltante__pieza">
            <strong>{pieza.nombre}</strong>
            <span className="faltante__identificacion">{pieza.identificacion}</span>
            <span>
              {pieza.rp === null ? null : <strong>RP {pieza.rp}</strong>}
              {pieza.vehiculo === null ? null : ` ${pieza.vehiculo}`}
            </span>
          </span>
          <Chip tone={hecho.tono}>{hecho.texto}</Chip>
        </header>
        <dl className="faltante__datos">
          <Dato nombre="El sistema decía" valor={faltante.el_sistema_decia} />
          <Dato nombre="Motivo" valor={`«${faltante.motivo}»`} />
          <Dato
            nombre="Quién lo cargó"
            valor={`${faltante.registrado_por} · ${cuando(faltante.cuando)} · ${DE_DONDE_SALE[faltante.origen]}`}
          />
          {faltante.resuelto_at === null ? null : (
            <Dato
              nombre="Quién lo resolvió"
              valor={[faltante.resuelto_por, cuando(faltante.resuelto_at), faltante.nota]
                .filter((parte) => parte !== null)
                .join(' · ')}
            />
          )}
        </dl>
        {faltante.estado === 'esperando_aprobacion' ? (
          <p className="faltante__espera">
            Nace del rechazo de una orden: se aplica con la aprobación de un superior.
          </p>
        ) : null}
        <div className="faltante__acciones">
          {faltante.foto_url === null ? null : (
            <a className="button-link" href={faltante.foto_url} target="_blank" rel="noreferrer">
              Ver la foto
            </a>
          )}
          {faltante.puede_resolver_ajuste && faltante.autorizacion_uuid !== null ? (
            <Link
              className="button-link button-link--primary"
              to={rutaDeAutorizacion(faltante.autorizacion_uuid)}
            >
              Aprobar el ajuste o rechazarlo
            </Link>
          ) : null}
          {onResolver !== undefined && faltante.estado === 'abierto' ? (
            <Button className="button--primary" onClick={onResolver}>
              Resolver
            </Button>
          ) : null}
        </div>
      </article>
    </li>
  )
}

function Dato({ nombre, valor }: { nombre: string; valor: string }) {
  return (
    <div>
      <dt>{nombre}</dt>
      <dd>{valor}</dd>
    </div>
  )
}
