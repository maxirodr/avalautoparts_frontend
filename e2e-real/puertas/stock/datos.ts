import { z } from 'zod'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { casoNuevo, como, recibido, type Caso } from '../predio/datos.ts'

/** El vehículo de los datos de prueba que ya está en el predio, con sus piezas en el stock. */
export const RP_EN_STOCK = 900006

const fichaSchema = z.object({
  uuid: z.string(),
  confirmacion: z.string(),
  fotos: z.array(z.object({ uuid: z.string() })),
})

/** La ficha como la ve quien vende. */
export const ficha = (mundo: Mundo, pieza: string) =>
  como(mundo, 'vendedor', (c) => c.get(`/stock/piezas/${pieza}`), fichaSchema)

/** Las piezas del vehículo que siguen sugeridas, como las ve quien recibe. */
export const sugeridasDe = async (mundo: Mundo, caso: Caso) =>
  (
    await como(
      mundo,
      'predio',
      (c) => c.get(`/stock/vehiculos/${caso.uuid}/piezas-sugeridas`),
      z.object({ piezas: z.array(z.object({ uuid: z.string() })) }),
    )
  ).piezas

/** Un vehículo recién recibido y una de sus piezas, todavía sugerida. */
export async function piezaSugerida(mundo: Mundo, unico: string) {
  const caso = await casoNuevo(mundo, unico)
  await recibido(mundo, caso)
  const [pieza] = await sugeridasDe(mundo, caso)
  if (pieza === undefined) throw new Error('El vehículo recibido no trajo piezas sugeridas.')
  return { caso, pieza: pieza.uuid }
}

export const confirmaciones = (caso: Caso) => `/stock/vehiculos/${caso.uuid}/confirmaciones`
