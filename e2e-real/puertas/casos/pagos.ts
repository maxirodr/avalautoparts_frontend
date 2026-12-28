import { z } from 'zod'
import { datos } from '../../../scripts/puerta/cliente.ts'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { administracion, casoNuevo, hoy, trae } from './datos.ts'

const factura = z.object({ uuid: z.string(), numero: z.string(), pagada: z.boolean() })
const plata = z.object({
  costo: z.number().nullable(),
  gastos: z.array(z.object({ uuid: z.string(), concepto: z.string() })),
})

/** El número de factura entra en la búsqueda (hasta 20). */
const numeroDe = (unico: string) => `P${unico}`.slice(-20)
const facturaDe = (unico: string, casos: string[] = []) => ({
  emisor: `Proveedor ${unico}`,
  tipo_comprobante: 'FA',
  numero: numeroDe(unico),
  fecha: hoy(),
  importe_total: 100000,
  casos: casos.map((caso) => ({ caso, importe: null })),
})

const buscarFactura = async (mundo: Mundo, unico: string) =>
  datos(
    await (await administracion(mundo)).get(`/casos/facturas?buscar=${numeroDe(unico)}`),
    z.array(factura),
  )[0]

async function facturaCargada(mundo: Mundo, unico: string) {
  const admin = await administracion(mundo)
  const varios = { ...facturaDe(unico), sin_detalle: true }
  return datos(await admin.post('/casos/facturas', varios), factura)
}
const plataDe = async (mundo: Mundo, caso: string) =>
  datos(await (await administracion(mundo)).get(`/casos/${caso}`), plata)

const gasto = (unico: string) => ({
  tipo: 'reparacion',
  concepto: `Gasto ${unico}`.slice(0, 160),
  importe: 5000,
  fecha: hoy(),
})

export const pagos: Escenarios = {
  'costo-update': async ({ yo, mundo, unico }) => {
    const caso = await casoNuevo(mundo, unico)
    return {
      hacer: async () => [
        await yo.put(`/casos/${caso}/costo`, { costo: 123400, estado_pago: 'se_adeuda' }),
      ],
      quedoHecho: async () => (await plataDe(mundo, caso)).costo === 123400,
    }
  },
  'gastos-store': async ({ yo, mundo, unico }) => {
    const caso = await casoNuevo(mundo, unico)
    const nuevo = gasto(unico)
    return {
      hacer: async () => [await yo.post(`/casos/${caso}/gastos`, nuevo)],
      quedoHecho: async () =>
        (await plataDe(mundo, caso)).gastos.some(({ concepto }) => concepto === nuevo.concepto),
    }
  },
  'gastos-destroy': async ({ yo, mundo, unico }) => {
    const caso = await casoNuevo(mundo, unico)
    const admin = await administracion(mundo)
    datos(await admin.post(`/casos/${caso}/gastos`, gasto(unico)), z.unknown())
    const [cargado] = (await plataDe(mundo, caso)).gastos
    if (cargado === undefined) throw new Error('El gasto no quedó.')
    return {
      hacer: async () => [await yo.borrar(`/casos/${caso}/gastos/${cargado.uuid}`)],
      quedoHecho: async () => (await plataDe(mundo, caso)).gastos.length === 0,
    }
  },
  'facturas-index': async ({ yo, mundo, unico }) => {
    await facturaCargada(mundo, unico)
    return {
      hacer: async () => [await yo.get(`/casos/facturas?buscar=${numeroDe(unico)}`)],
      trajo: trae(numeroDe(unico)),
    }
  },
  'facturas-store': async ({ yo, mundo, unico }) => {
    const caso = await casoNuevo(mundo, unico)
    return {
      hacer: async () => [await yo.post('/casos/facturas', facturaDe(unico, [caso]))],
      quedoHecho: async () => (await buscarFactura(mundo, unico)) !== undefined,
    }
  },
  'facturas-update': async ({ yo, mundo, unico }) => {
    const { uuid } = await facturaCargada(mundo, unico)
    const otro = `${unico}x`
    return {
      hacer: async () => [
        await yo.put(`/casos/facturas/${uuid}`, { ...facturaDe(otro), sin_detalle: true }),
      ],
      quedoHecho: async () => (await buscarFactura(mundo, otro))?.uuid === uuid,
    }
  },
  'ordenes-pago-store': async ({ yo, mundo, unico }) => {
    const { uuid } = await facturaCargada(mundo, unico)
    const orden = {
      uuid: crypto.randomUUID(),
      facturas: [{ factura: uuid, importe: null }],
      fecha: hoy(),
      medio: 'Transferencia',
    }
    return {
      hacer: async () => [await yo.post('/casos/ordenes-pago', orden)],
      quedoHecho: async () => (await buscarFactura(mundo, unico))?.pagada === true,
    }
  },
  'ordenes-pago-index': async ({ yo, mundo, unico }) => {
    const { uuid } = await facturaCargada(mundo, unico)
    const orden = {
      uuid: crypto.randomUUID(),
      facturas: [{ factura: uuid, importe: null }],
      fecha: hoy(),
      medio: 'Transferencia',
    }
    const admin = await administracion(mundo)
    datos(await admin.post('/casos/ordenes-pago', orden), z.unknown())
    return {
      hacer: async () => [await yo.get('/casos/ordenes-pago?per_page=100')],
      trajo: trae(orden.uuid),
    }
  },
}
