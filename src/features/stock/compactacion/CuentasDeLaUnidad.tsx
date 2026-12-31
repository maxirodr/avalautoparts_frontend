import type { Unidad } from './compactacionApi'

/** Las cuentas del vehículo antes de decidir: qué se pidió, qué se vendió, qué hay guardado y qué falta. */
export function CuentasDeLaUnidad({ piezas }: Pick<Unidad, 'piezas'>) {
  const cuentas: readonly (readonly [string, number])[] = [
    ['Cargadas', piezas.cargadas],
    ['Pedidas', piezas.pedidas],
    ['Vendidas', piezas.vendidas],
    ['En depósito', piezas.en_deposito],
    ['En el vehículo', piezas.en_el_vehiculo],
    ['Faltantes', piezas.faltantes],
  ]
  return (
    <dl className="compactacion__cuentas">
      {cuentas.map(([nombre, cuantas]) => (
        <div key={nombre}>
          <dt>{nombre}</dt>
          <dd>{cuantas}</dd>
        </div>
      ))}
    </dl>
  )
}
