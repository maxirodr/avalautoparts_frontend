import { useRpPropuesto } from '../useCasos'

/** El RP que va a tomar el caso; se confirma al guardar. */
export function RpQueAsigna() {
  const { data, error } = useRpPropuesto(true)
  return (
    <section className="casos-rp-propuesto" aria-label="RP que asigna el sistema">
      <p className="casos-rp-propuesto__titulo">RP que asigna el sistema</p>
      <p className="casos-rp-propuesto__numero">{data ?? (error === null ? '…' : '—')}</p>
      <p className="casos-rp-propuesto__nota">
        {error?.message ??
          'Es correlativo y único de por vida: no se reinicia y no se reutiliza aunque el caso después se anule. Si otra persona guarda antes, toma el siguiente.'}
      </p>
    </section>
  )
}
