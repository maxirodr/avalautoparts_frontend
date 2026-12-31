import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { Cliente } from '../../../scripts/puerta/cliente.ts'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { como } from '../predio/datos.ts'
import { piezaSugerida } from './datos.ts'

const faltantes = z.array(z.object({ uuid: z.string() }))

/** El formulario del celular: la foto es opcional y acá no va. */
function registrar(cliente: Cliente, uuid: string, pieza: string, motivo: string) {
  const formulario = new FormData()
  formulario.append('uuid', uuid)
  formulario.append('pieza', pieza)
  formulario.append('motivo', motivo)
  return cliente.mandarFormulario('/stock/faltantes', formulario)
}

/** Una diferencia abierta, registrada por quien trabaja en el depósito. */
export async function faltanteAbierto(mundo: Mundo, unico: string) {
  const { pieza } = await piezaSugerida(mundo, unico)
  const uuid = randomUUID()
  await como(
    mundo,
    'deposito',
    (c) => registrar(c, uuid, pieza, `No está en su lugar ${unico}`),
    z.unknown(),
  )
  return { uuid, pieza }
}

const estaEntre = async (mundo: Mundo, cuales: 'abiertos' | 'resueltos', uuid: string) =>
  (
    await como(
      mundo,
      'supervision',
      (c) => c.get(`/stock/faltantes?estado=${cuales}&per_page=100`),
      faltantes,
    )
  ).some((uno) => uno.uuid === uuid)

export const escenariosDeFaltantes: Escenarios = {
  'faltantes-ver': async ({ yo, mundo, unico }) => {
    const { uuid } = await faltanteAbierto(mundo, unico)
    return {
      hacer: async () => [
        await yo.get('/stock/faltantes?per_page=100'),
        await yo.get('/stock/faltantes/resumen'),
      ],
      trajo: ([lista]) => lista?.texto.includes(uuid) === true,
    }
  },
  'faltante-registrar': async ({ yo, mundo, unico }) => {
    const { pieza } = await piezaSugerida(mundo, unico)
    const uuid = randomUUID()
    return {
      hacer: async () => [await registrar(yo, uuid, pieza, `No aparece ${unico}`)],
      quedoHecho: () => estaEntre(mundo, 'abiertos', uuid),
    }
  },
  'faltante-resolver': async ({ yo, mundo, unico }) => {
    const { uuid } = await faltanteAbierto(mundo, unico)
    return {
      hacer: async () => [
        await yo.post(`/stock/faltantes/${uuid}/resolucion`, {
          resolucion: 'aparecio',
          nota: `Estaba en el piso ${unico}`,
        }),
      ],
      quedoHecho: () => estaEntre(mundo, 'resueltos', uuid),
    }
  },
}
