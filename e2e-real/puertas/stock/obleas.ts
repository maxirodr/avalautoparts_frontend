import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { como, recibido } from '../predio/datos.ts'
import { preparar } from '../tramites/datos.ts'
import { conPlanilla } from '../tramites/planillas.ts'
import { loteDe, recibirEnDeposito, type FilaDeDeposito } from './vehiculos.ts'

interface ConOblea {
  rp: number
  pieza: string
  numero: string
}

/**
 * Una baja finalizada con su planilla cargada y el vehículo ya en el predio: sus piezas bajan al
 * depósito con la oblea que el ente les asignó, lista para pegar.
 */
async function vehiculoConObleas(mundo: Mundo): Promise<ConOblea[]> {
  const { caso, tramite, planilla } = await conPlanilla(mundo)
  await preparar(mundo, (a) =>
    a.post(`/tramites/planillas/${planilla}/cargar`, { confirmar: true }),
  )
  await preparar(mundo, (a) => a.post(`/tramites/${tramite}/finalizar`))
  await recibido(mundo, caso)
  const piezas = await loteDe(mundo, caso.rp)
  if (piezas.length === 0) throw new Error(`El RP ${String(caso.rp)} no trajo piezas al stock.`)
  await recibirEnDeposito(
    mundo,
    piezas.map(({ uuid }) => uuid),
  )
  return (await loteDe(mundo, caso.rp)).flatMap(({ uuid, oblea }) =>
    oblea?.se_puede_pegar === true ? [{ rp: caso.rp, pieza: uuid, numero: oblea.numero }] : [],
  )
}

const sinUsar = new WeakMap<Mundo, ConOblea[]>()
const filaDe = async (mundo: Mundo, { rp, pieza }: ConOblea): Promise<FilaDeDeposito | undefined> =>
  (await loteDe(mundo, rp)).find(({ uuid }) => uuid === pieza)

/** Una pieza con su oblea todavía sin pegar ni perder. Se arma otro vehículo cuando se acaban. */
async function porPegar(mundo: Mundo): Promise<ConOblea> {
  const quedan = sinUsar.get(mundo) ?? []
  sinUsar.set(mundo, quedan)
  for (;;) {
    const [primera] = quedan
    if (primera === undefined) {
      quedan.push(...(await vehiculoConObleas(mundo)))
      if (quedan.length === 0) throw new Error('Ninguna pieza quedó con su oblea para pegar.')
      continue
    }
    const fila = await filaDe(mundo, primera)
    if (fila?.oblea?.se_puede_pegar === true && !fila.oblea.pegada && !fila.oblea.perdida) {
      return primera
    }
    quedan.shift()
  }
}

const pegadas = new WeakMap<Mundo, Promise<ConOblea>>()

/** Una pieza con la oblea ya pegada por el depósito: la misma para toda la corrida. */
function pegada(mundo: Mundo): Promise<ConOblea> {
  const ya = pegadas.get(mundo)
  if (ya !== undefined) return ya
  const nueva = (async () => {
    const una = await porPegar(mundo)
    await como(
      mundo,
      'deposito',
      (c) => c.post(`/stock/piezas/${una.pieza}/oblea`, { codigo: una.numero, uuid: randomUUID() }),
      z.unknown(),
    )
    return una
  })()
  pegadas.set(mundo, nueva)
  return nueva
}

const historia = z.object({ historia: z.array(z.object({ motivo: z.string().nullable() })) })

export const obleas: Escenarios = {
  'oblea-pegar': async ({ yo, mundo }) => {
    const una = await porPegar(mundo)
    return {
      hacer: async () => [
        await yo.post(`/stock/piezas/${una.pieza}/oblea`, {
          codigo: una.numero,
          uuid: randomUUID(),
        }),
      ],
      quedoHecho: async () => (await filaDe(mundo, una))?.oblea?.pegada === true,
    }
  },
  'oblea-perdida': async ({ yo, mundo, unico }) => {
    const una = await porPegar(mundo)
    return {
      hacer: async () => [
        await yo.post(`/stock/piezas/${una.pieza}/oblea/perdida`, {
          motivo: `Se despegó en la prueba ${unico}`,
        }),
      ],
      quedoHecho: async () => (await filaDe(mundo, una))?.oblea?.perdida === true,
    }
  },
  'oblea-correccion': async ({ yo, mundo, unico }) => {
    const una = await pegada(mundo)
    const motivo = `Estaba pegada en otra pieza ${unico}`
    return {
      hacer: async () => [await yo.post(`/stock/piezas/${una.pieza}/oblea/correccion`, { motivo })],
      quedoHecho: async () =>
        (
          await como(mundo, 'vendedor', (c) => c.get(`/stock/piezas/${una.pieza}`), historia)
        ).historia.some((paso) => paso.motivo === motivo),
    }
  },
}
