import type { Escenario, Escenarios } from '../../scripts/puerta/escenario.ts'
import { conPapel, dominioDe, hoy, trae } from './casos/datos.ts'
import { mantenimiento } from './casos08/mantenimiento.ts'
import {
  aTexto,
  datosDeEntrada,
  leer08,
  provincia,
  un08,
  type Expediente,
} from './casos08/datos.ts'

/** Registra algo del expediente y comprueba en el expediente que quedó. */
const registrar =
  (
    etapa: Parameters<typeof un08>[2],
    parte: string,
    campos: (
      unico: string,
    ) => Promise<Record<string, string | number>> | Record<string, string | number>,
    quedo: (expediente: Expediente) => boolean,
  ): Escenario =>
  async ({ yo, mundo, unico }) => {
    const caso = await un08(mundo, unico, etapa)
    const formulario = conPapel(aTexto(await campos(unico)))
    return {
      hacer: async () => [await yo.mandarFormulario(`/casos08/${caso}/${parte}`, formulario)],
      quedoHecho: async () => quedo(await leer08(mundo, caso)),
    }
  }

export const escenarios: Escenarios = {
  index: async ({ yo, mundo, unico }) => {
    const caso = await un08(mundo, unico)
    return { hacer: async () => [await yo.get('/casos08?per_page=100')], trajo: trae(caso) }
  },
  resumen: ({ yo }) =>
    Promise.resolve({ hacer: async () => [await yo.get('/casos08/resumen')], trajo: trae('data') }),
  show: async ({ yo, mundo, unico }) => {
    const caso = await un08(mundo, unico)
    return { hacer: async () => [await yo.get(`/casos08/${caso}`)], trajo: trae(dominioDe(unico)) }
  },
  'guardar-datos': async ({ yo, mundo, unico }) => {
    const caso = await un08(mundo, unico)
    const entrada = await datosDeEntrada(mundo)
    return {
      hacer: async () => [await yo.put(`/casos08/${caso}/datos`, entrada)],
      quedoHecho: async () => (await leer08(mundo, caso)).registro === entrada.registro,
    }
  },
  'registrar-compra': registrar(
    'con-datos',
    'compras',
    (unico) => ({ tipo: 'factura_compania', numero: `C${unico}`.slice(-30), fecha: hoy() }),
    (e) => e.compras.length === 1,
  ),
  transferir: async ({ yo, mundo, unico }) => {
    const caso = await un08(mundo, unico, 'con-datos')
    const campos = {
      tipo: 'a_aval',
      registro: 'Registro Ficticio 2',
      provincia_id: await provincia(mundo),
      ente: 'provincia',
      fecha: hoy(),
    }
    return {
      hacer: async () => [
        await yo.mandarFormulario(`/casos08/${caso}/transferencias`, conPapel(aTexto(campos))),
      ],
      quedoHecho: async () => (await leer08(mundo, caso)).transferencias.length === 1,
    }
  },
  'registrar-venta': registrar(
    'de-aval',
    'venta',
    (unico) => ({ comprador: `Cliente ${unico}`, fecha: hoy() }),
    (e) => e.venta !== null,
  ),
  'registrar-denuncia': registrar(
    'vendido',
    'denuncia',
    () => ({ fecha: hoy() }),
    (e) => e.denuncia !== null,
  ),
  'pedir-denuncia': async ({ yo, mundo, unico }) => {
    const caso = await un08(mundo, unico, 'con-datos')
    return {
      hacer: async () => [await yo.put(`/casos08/${caso}/denuncia-requerida`, { requerida: true })],
      quedoHecho: async () => (await leer08(mundo, caso)).denuncia_requerida === true,
    }
  },
  'completar-tramite': async ({ yo, mundo, unico }) => {
    const caso = await un08(mundo, unico, 'de-aval')
    const tramite = (await leer08(mundo, caso)).tramites.find(({ pendiente }) => pendiente)
    if (tramite === undefined) throw new Error('La transferencia no propuso ningún trámite.')
    const campos = { tipo: 'cambio', ente: 'Ente Ficticio', fecha: hoy() }
    return {
      hacer: async () => [
        await yo.mandarFormulario(`/casos08/${caso}/tramites/${tramite.uuid}`, conPapel(campos)),
      ],
      quedoHecho: async () =>
        (await leer08(mundo, caso)).tramites.some((t) => t.uuid === tramite.uuid && !t.pendiente),
    }
  },
  'vuelve-a-la-baja': async ({ yo, mundo, unico }) => {
    const caso = await un08(mundo, unico, 'con-datos')
    return {
      hacer: async () => [
        await yo.post(`/casos08/${caso}/vuelve-a-la-baja`, { motivo: `Puerta ${unico}` }),
      ],
      quedoHecho: async () => (await leer08(mundo, caso)).vuelve_a_la_baja !== null,
    }
  },
  ...mantenimiento,
}
