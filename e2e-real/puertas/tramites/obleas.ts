import { z } from 'zod'
import { datos } from '../../../scripts/puerta/cliente.ts'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { administracion, leer, PDF, preparar, siguiente } from './datos.ts'
import { conPlanilla, planillaDe } from './planillas.ts'

const HOY = new Date().toISOString().slice(0, 10)
const obleasSchema = z.array(z.object({ uuid: z.string(), numero: z.string(), estado: z.string() }))
const comprasSchema = z.array(
  z.object({ uuid: z.string(), llegaron: z.number(), observacion: z.string().nullable() }),
)

/** Un número de oblea definitiva inventado (AB y 8 dígitos), distinto en cada llamada. */
const numeroNuevo = () => `AB6${String(siguiente()).padStart(7, '0')}`

export async function compra(mundo: Mundo, cantidad = 1): Promise<string> {
  const respuesta = await (
    await administracion(mundo)
  ).post('/tramites/obleas/compras', {
    tipo: 'definitiva',
    cantidad,
    fecha: HOY,
  })
  return datos(respuesta, z.object({ uuid: z.string() })).uuid
}

const llegaron = (mundo: Mundo, uuid: string, numeros: string[]) =>
  preparar(mundo, (a) =>
    a.post(`/tramites/obleas/compras/${uuid}/llegadas`, { fecha: HOY, numeros, confirmar: true }),
  )

const laOblea = async (mundo: Mundo, numero: string) =>
  (await leer(mundo, `/tramites/obleas?buscar=${numero}`, obleasSchema))[0]

/** Una oblea comprada que ya llegó y está en el stock. */
export async function enStock(mundo: Mundo) {
  const numero = numeroNuevo()
  await llegaron(mundo, await compra(mundo), [numero])
  const oblea = await laOblea(mundo, numero)
  if (oblea === undefined) throw new Error('La oblea que llegó no está en el stock.')
  return oblea
}

/** Una oblea que se perdió y quedó dada de baja, esperando la denuncia. */
export async function perdida(mundo: Mundo) {
  const oblea = await enStock(mundo)
  await preparar(mundo, (a) =>
    a.post(`/tramites/obleas/${oblea.uuid}/perdida`, { motivo: 'Robada en la prueba' }),
  )
  return oblea
}

const compras = (mundo: Mundo) =>
  leer(mundo, '/tramites/obleas/compras?per_page=100', comprasSchema)

const estadoDe = async (mundo: Mundo, numero: string) => (await laOblea(mundo, numero))?.estado

const paraPegar = new WeakMap<Mundo, Promise<string>>()

/** Una baja en papel finalizada con su planilla cargada: sus obleas ya se pueden pegar. Una por corrida. */
export function obleaParaPegar(mundo: Mundo): Promise<string> {
  const hecha =
    paraPegar.get(mundo) ??
    (async () => {
      const { tramite, planilla } = await conPlanilla(mundo)
      await preparar(mundo, (a) =>
        a.post(`/tramites/planillas/${planilla}/cargar`, { confirmar: true }),
      )
      await preparar(mundo, (a) => a.post(`/tramites/${tramite}/finalizar`))
      const cargado = (await planillaDe(mundo, planilla)).renglones.find((r) => r.cargado)
      if (cargado === undefined) throw new Error('La planilla no cargó ninguna oblea.')
      return planilla
    })()
  paraPegar.set(mundo, hecha)
  return hecha
}

export const escenariosDeObleas: Escenarios = {
  'obleas-ver': async ({ yo, mundo }) => {
    const { numero } = await enStock(mundo)
    return {
      hacer: async () => [await yo.get(`/tramites/obleas?buscar=${numero}`)],
      trajo: ([respuesta]) => respuesta?.texto.includes(numero) === true,
    }
  },
  'obleas-resumen': async ({ yo, mundo }) => {
    await enStock(mundo)
    return {
      hacer: async () => [await yo.get('/tramites/obleas/resumen')],
      trajo: ([respuesta]) => respuesta?.texto.includes('"disponibles"') === true,
    }
  },
  'obleas-compras-ver': async ({ yo, mundo }) => {
    const uuid = await compra(mundo)
    return {
      hacer: async () => [await yo.get('/tramites/obleas/compras?per_page=100')],
      trajo: ([respuesta]) => respuesta?.texto.includes(uuid) === true,
    }
  },
  'obleas-compra-registrar': ({ yo, mundo, unico }) => {
    const observacion = `Compra ${unico}`
    return Promise.resolve({
      hacer: async () => [
        await yo.post('/tramites/obleas/compras', {
          tipo: 'definitiva',
          cantidad: 1,
          fecha: HOY,
          observacion,
        }),
      ],
      quedoHecho: async () => (await compras(mundo)).some((c) => c.observacion === observacion),
    })
  },
  'obleas-llegada-registrar': async ({ yo, mundo }) => {
    const uuid = await compra(mundo)
    const numero = numeroNuevo()
    return {
      hacer: async () => [
        await yo.post(`/tramites/obleas/compras/${uuid}/llegadas`, {
          fecha: HOY,
          numeros: [numero],
        }),
      ],
      quedoHecho: async () => (await laOblea(mundo, numero)) !== undefined,
    }
  },
  'obleas-llegada-repetida': async ({ yo, mundo }) => {
    const uuid = await compra(mundo, 2)
    const numero = numeroNuevo()
    await llegaron(mundo, uuid, [numero])
    return {
      hacer: async () => [
        await yo.post(`/tramites/obleas/compras/${uuid}/llegadas`, {
          fecha: HOY,
          numeros: [numero],
        }),
      ],
      quedoHecho: async () => (await compras(mundo)).find((c) => c.uuid === uuid)?.llegaron === 2,
    }
  },
  'oblea-perdida': async ({ yo, mundo }) => {
    const { uuid, numero } = await enStock(mundo)
    return {
      hacer: async () => [
        await yo.post(`/tramites/obleas/${uuid}/perdida`, { motivo: 'Se rompió en la prueba' }),
      ],
      quedoHecho: async () => (await estadoDe(mundo, numero)) !== 'disponible',
    }
  },
  'oblea-denuncia': async ({ yo, mundo }) => {
    const { uuid, numero } = await perdida(mundo)
    return {
      hacer: async () => [await yo.subirFormulario(`/tramites/obleas/${uuid}/denuncia`, {}, PDF)],
      quedoHecho: async () => (await estadoDe(mundo, numero)) === 'denunciada',
    }
  },
  'obleas-para-pegar': async ({ yo, mundo }) => {
    const planilla = await obleaParaPegar(mundo)
    const cargada = (await planillaDe(mundo, planilla)).renglones.find((r) => r.cargado)?.numero
    if (cargada == null) throw new Error('No quedó ninguna oblea para pegar.')
    return {
      hacer: async () => [await yo.get('/tramites/obleas/para-pegar?per_page=100')],
      trajo: ([respuesta]) => respuesta?.texto.includes(cargada) === true,
    }
  },
}
