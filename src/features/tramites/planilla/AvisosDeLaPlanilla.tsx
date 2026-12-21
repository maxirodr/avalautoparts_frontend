import type { Planilla } from '../api/planillasApi'

const CAMPOS: ReadonlyMap<string, string> = new Map([
  ['certificado_baja', 'Certificado de baja'],
  ['numero_control', 'Número de control'],
  ['numero_tramite', 'Número de trámite'],
  ['anio', 'Año'],
  ['marca_motor', 'Marca del motor'],
  ['numero_motor', 'Número de motor'],
  ['marca_chasis', 'Marca del chasis'],
  ['numero_chasis', 'Número de chasis'],
])

/** Lo que conviene mirar antes de confirmar. Son avisos: ninguno frena la carga. */
export function AvisosDeLaPlanilla({ planilla }: { planilla: Planilla }) {
  const {
    avisos,
    diferencias_con_la_ficha: diferencias,
    declaradas_que_no_vinieron: faltan,
  } = planilla
  const lineas = [
    ...(avisos ?? []),
    ...(planilla.falta_constancia_ingeniero
      ? ['Vinieron piezas con asterisco y todavía falta la constancia del ingeniero.']
      : []),
    ...diferencias.map(
      ({ campo, en_la_ficha, en_la_planilla }) =>
        `${CAMPOS.get(campo) ?? campo}: la ficha dice «${en_la_ficha ?? ''}» y la planilla «${en_la_planilla ?? ''}».`,
    ),
  ]
  if (lineas.length === 0 && faltan.length === 0) return null

  return (
    <section className="tramite-panel tramite-aviso" aria-label="Para mirar antes de confirmar">
      <h2>Para mirar antes de confirmar</h2>
      <ul className="tramite-lista">
        {lineas.map((linea) => (
          <li key={linea}>{linea}</li>
        ))}
        {faltan.length === 0 ? null : (
          <li>
            Declaradas que no vinieron, y no van a llevar oblea:{' '}
            {faltan.map(({ descripcion }) => descripcion).join(', ')}.
          </li>
        )}
      </ul>
    </section>
  )
}
