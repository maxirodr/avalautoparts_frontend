import type { PredioOcupado, SectorOcupado, ZonaOcupada } from '../api/ocupacionApi'

export interface SectorAbierto {
  uuid: string
  nombre: string
}

interface PredioEnNumerosProps {
  predio: PredioOcupado
  onAbrir: (sector: SectorAbierto) => void
}

/** Cada zona con sus sectores: cuántos hay y cuántos entran. Al tocar uno se ve cuáles son. */
export function PredioEnNumeros({ predio, onAbrir }: PredioEnNumerosProps) {
  return (
    <section className="ocupacion__predio" aria-label={predio.nombre}>
      <h2>{predio.nombre}</h2>
      <p>{`${String(predio.porcentaje_ocupado)} % ocupado · ${String(predio.ocupados)} de ${String(predio.tope)} · ${libres(predio.libres)}`}</p>
      {predio.zonas.map((zona) => (
        <div key={zona.uuid} className="ocupacion__zona">
          <div>
            <h3>{tituloDeLaZona(zona)}</h3>
            <p>{`${String(zona.ocupados)} de ${String(zona.tope)}`}</p>
          </div>
          <ul>
            {zona.sectores.map((sector) => (
              <li key={sector.uuid}>
                <button
                  type="button"
                  className={`ocupacion__sector${sector.lleno ? ' ocupacion__sector--lleno' : ''}`}
                  onClick={() => {
                    onAbrir({ uuid: sector.uuid, nombre: `${predio.nombre} · ${sector.etiqueta}` })
                  }}
                >
                  <span>{sector.etiqueta}</span>
                  <strong>{sector.ocupados}</strong>
                  <span>{estadoDelSector(sector)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}

const libres = (cuantos: number) =>
  cuantos === 1 ? '1 lugar libre' : `${String(cuantos)} lugares libres`

const tituloDeLaZona = ({ letra, nombre }: ZonaOcupada) =>
  nombre === null ? `Zona ${letra}` : `Zona ${letra} · ${nombre}`

function estadoDelSector({ lleno, libres: quedan, ocupados }: SectorOcupado): string {
  if (lleno) return 'Completo'
  if (quedan === null) return 'Sin tope'
  if (ocupados === 0) return `Vacío · entran ${String(quedan)}`
  return quedan === 1 ? '1 libre' : `${String(quedan)} libres`
}
