import { z } from 'zod'
import { datos, type Respuesta } from '../../../scripts/puerta/cliente.ts'
import type { Escenario, Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { administracion, conPapel, hoy } from '../casos/datos.ts'
import { aTexto, leer08, un08, type Expediente } from './datos.ts'

const preparar = async (mundo: Mundo, hecho: Promise<Respuesta>) => {
  datos(await hecho, z.unknown())
  return mundo
}

/** Un 08 a nombre de Aval, con lo que la acción necesita ya cargado por Administración. */
async function deAval(mundo: Mundo, unico: string, antes?: (caso: string) => Promise<unknown>) {
  const caso = await un08(mundo, unico, 'de-aval')
  if (antes !== undefined) await antes(caso)
  return caso
}

const cuota = (unico: string) => ({
  ente: 'provincia',
  periodo: `C${unico}`.slice(-20),
  importe: 150000,
  vence_el: hoy(),
})

const conTenencia = (mundo: Mundo, tipo: string) => async (caso: string) => {
  const admin = await administracion(mundo)
  const formulario = conPapel({ tipo, fecha: hoy() })
  await preparar(mundo, admin.mandarFormulario(`/casos08/${caso}/tenencias`, formulario))
}

const sobreTenencia =
  (
    tipo: string,
    parte: string,
    campos: Record<string, string | number>,
    quedo: (e: Expediente) => boolean,
  ): Escenario =>
  async ({ yo, mundo, unico }) => {
    const caso = await deAval(mundo, unico, conTenencia(mundo, tipo))
    const [abierta] = (await leer08(mundo, caso)).tenencias
    if (abierta === undefined) throw new Error('La tenencia no quedó.')
    const camino = `/casos08/${caso}/tenencias/${abierta.uuid}/${parte}`
    return {
      hacer: async () => [await yo.mandarFormulario(camino, conPapel(aTexto(campos)))],
      quedoHecho: async () => quedo(await leer08(mundo, caso)),
    }
  }

export const mantenimiento: Escenarios = {
  'abrir-tenencia': async ({ yo, mundo, unico }) => {
    const caso = await deAval(mundo, unico)
    const formulario = conPapel({ tipo: 'estadia', fecha: hoy() })
    return {
      hacer: async () => [await yo.mandarFormulario(`/casos08/${caso}/tenencias`, formulario)],
      quedoHecho: async () => (await leer08(mundo, caso)).tenencias.length === 1,
    }
  },
  'cerrar-tenencia': sobreTenencia('estadia', 'salida', { fecha: hoy() }, (e) =>
    e.tenencias.every(({ hasta }) => hasta !== null),
  ),
  'registrar-seguro': sobreTenencia(
    'flota',
    'seguros',
    { poliza: 'POL-E2E-1', importe: 90000 },
    (e) => e.tenencias.some(({ seguros }) => seguros.length === 1),
  ),
  'registrar-cuota': async ({ yo, mundo, unico }) => {
    const caso = await deAval(mundo, unico)
    return {
      hacer: async () => [await yo.post(`/casos08/${caso}/cuotas`, cuota(unico))],
      quedoHecho: async () => (await leer08(mundo, caso)).cuotas.length === 1,
    }
  },
  'pagar-cuota': async ({ yo, mundo, unico }) => {
    const caso = await deAval(mundo, unico, async (uuid) => {
      const admin = await administracion(mundo)
      await preparar(mundo, admin.post(`/casos08/${uuid}/cuotas`, cuota(unico)))
    })
    const [impaga] = (await leer08(mundo, caso)).cuotas
    if (impaga === undefined) throw new Error('La cuota no quedó.')
    const camino = `/casos08/${caso}/cuotas/${impaga.uuid}/pago`
    return {
      hacer: async () => [await yo.mandarFormulario(camino, conPapel({ fecha: hoy() }))],
      quedoHecho: async () => (await leer08(mundo, caso)).cuotas.every(({ pagada }) => pagada),
    }
  },
  'registrar-multa': async ({ yo, mundo, unico }) => {
    const caso = await deAval(mundo, unico)
    const formulario = conPapel({ importe: '30000', fecha: hoy() })
    return {
      hacer: async () => [await yo.mandarFormulario(`/casos08/${caso}/multas`, formulario)],
      quedoHecho: async () => (await leer08(mundo, caso)).multas.length === 1,
    }
  },
  'registrar-paso-de-exencion': async ({ yo, mundo, unico }) => {
    const caso = await deAval(mundo, unico)
    const formulario = conPapel({ paso: 'presentada', numero_tramite: 'TR-E2E-1', fecha: hoy() })
    return {
      hacer: async () => [await yo.mandarFormulario(`/casos08/${caso}/exencion/pasos`, formulario)],
      quedoHecho: async () => (await leer08(mundo, caso)).exencion?.estado.valor === 'presentada',
    }
  },
  'controlar-exencion': async ({ yo, mundo, unico }) => {
    const caso = await deAval(mundo, unico)
    const control = { cuotas: [{ cuota: `1/${unico}`.slice(0, 20), tipo: 'completa' }] }
    return {
      hacer: async () => [await yo.put(`/casos08/${caso}/exencion/cuotas`, control)],
      quedoHecho: async () => (await leer08(mundo, caso)).exencion?.cuotas.length === 1,
    }
  },
}
