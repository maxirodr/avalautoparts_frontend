import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { TextField } from '@/shared/ui/TextField'
import type { PiezaEsperada } from '../api/predioApi'
import type { MarcaDePieza, MarcasDePiezas } from '../recepcion/cargaDeRecepcion'

const ESTADOS: readonly { estado: MarcaDePieza['estado']; texto: string }[] = [
  { estado: 'falta', texto: 'Falta' },
  { estado: 'rota', texto: 'Roto' },
  { estado: 'esta', texto: 'Está bien' },
]
const MAXIMO_BUENAS = 50

const sinTildes = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

interface MarcarPiezasProps {
  piezas: readonly PiezaEsperada[]
  marcas: MarcasDePiezas
  onCambiar: (marcas: MarcasDePiezas) => void
  onClose: () => void
}

/** La lista entera, con tres botones grandes por pieza. Tocar de nuevo el mismo lo desmarca. */
export function MarcarPiezas({ piezas, marcas, onCambiar, onClose }: MarcarPiezasProps) {
  const [filtro, setFiltro] = useState('')
  const buscada = sinTildes(filtro.trim())
  const visibles = piezas.filter(({ descripcion }) => sinTildes(descripcion).includes(buscada))

  const marcar = ({ uuid, descripcion }: PiezaEsperada, estado: MarcaDePieza['estado']) => {
    const resto = Object.fromEntries(Object.entries(marcas).filter(([clave]) => clave !== uuid))
    const laDesmarca = marcas[uuid]?.estado === estado
    onCambiar(laDesmarca ? resto : { ...resto, [uuid]: { descripcion, estado, quedan: 0 } })
  }

  return (
    <Dialog title="Piezas del vehículo" onClose={onClose} closeLabel="Listo">
      <TextField
        label="Buscar pieza"
        type="search"
        autoComplete="off"
        value={filtro}
        onChange={(event) => {
          setFiltro(event.target.value)
        }}
      />
      {visibles.length === 0 ? <p role="status">Ninguna pieza coincide.</p> : null}
      <ul className="marcar">
        {visibles.map((pieza) => {
          const marca = marcas[pieza.uuid]
          return (
            <li key={pieza.uuid} aria-label={pieza.descripcion}>
              <strong>{pieza.descripcion}</strong>
              <div className="marcar__botones">
                {ESTADOS.map(({ estado, texto }) => (
                  <Button
                    key={estado}
                    className={`marcar__boton marcar__boton--${estado}`}
                    aria-pressed={marca?.estado === estado}
                    onClick={() => {
                      marcar(pieza, estado)
                    }}
                  >
                    {texto}
                  </Button>
                ))}
              </div>
              {marca === undefined || marca.estado === 'esta' ? null : (
                <TextField
                  label="Si llegaron algunas buenas, ¿cuántas?"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={MAXIMO_BUENAS}
                  value={marca.quedan === 0 ? '' : marca.quedan}
                  onChange={(event) => {
                    const cuantas = Math.trunc(Number(event.target.value))
                    const quedan = Math.min(Math.max(cuantas, 0), MAXIMO_BUENAS)
                    onCambiar({ ...marcas, [pieza.uuid]: { ...marca, quedan } })
                  }}
                />
              )}
            </li>
          )
        })}
      </ul>
    </Dialog>
  )
}
