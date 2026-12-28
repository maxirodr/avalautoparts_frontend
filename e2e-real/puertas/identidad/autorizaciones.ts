import { z } from 'zod'
import { datos, type Cliente } from '../../../scripts/puerta/cliente.ts'
import type { Contexto, Escenario, Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import type { NoCuenta } from '../../../scripts/puerta/veredicto.ts'
import { crearPersona, ponerContrasena } from '../../../scripts/puerta/personas.ts'
import { ponerleAjuste, sacarleAjuste } from './ajustes.ts'
import { buscarPersona, uuidDe } from './datos.ts'

const RAIZ = '/identidad/autorizaciones'
const PERMISO_PARA_PEDIR = 'casos.anular'
const MOTIVO = 'Prueba de la puerta'
/** Otra persona de Administración: así el pedido nunca es del usuario en prueba. */
export const PEDIDOR = 'pedidor'

const creado = z.object({ uuid: z.string() })
const anulacion = z.object({ anulacion: z.object({ pedido: z.string() }) })
const pedidos = z.array(creado)
const pedido = z.object({ uuid: z.string(), estado: z.string() })
const tipos = z.array(
  z.object({ tipo: z.string(), requiere: z.boolean(), se_puede_desactivar: z.boolean() }),
)

let ultimoDominio = 100

/** Un caso nuevo cargado por Administración, con dominio inventado. */
async function casoNuevo(mundo: Mundo): Promise<string> {
  ultimoDominio += 1
  const administracion = await mundo.como('administracion')
  const respuesta = await administracion.post('/casos', {
    tipo_caso: 'baja_04d',
    vehiculo: { dominio: `ZZ${ultimoDominio}ZZ`, anio: 2019 },
  })
  return datos(respuesta, creado).uuid
}

async function pedirAnulacion(mundo: Mundo, quien: Cliente): Promise<string> {
  const caso = await casoNuevo(mundo)
  const respuesta = await quien.post(`/casos/${caso}/anulacion`, { motivo: MOTIVO })
  return datos(respuesta, anulacion).anulacion.pedido
}

export async function pedidor(mundo: Mundo): Promise<Cliente> {
  if ((await buscarPersona(mundo, PEDIDOR)) === null) {
    const persona = await crearPersona(mundo, { usuario: PEDIDOR, roles: ['Administración'] })
    await ponerContrasena(mundo, persona.email)
  }
  return mundo.como(PEDIDOR)
}

export const pedidoAjeno = async (mundo: Mundo) => pedirAnulacion(mundo, await pedidor(mundo))

/** Un pedido a su nombre. A quien no puede pedirlo se le presta el permiso solo para eso. */
export async function pedidoPropio({ yo, mundo, usuario, conSesion }: Contexto): Promise<string> {
  // Quien no puede entrar no pudo pedir nada: se prueba sobre el de otro.
  if (!conSesion) return pedidoAjeno(mundo)
  const uuid = await uuidDe(mundo, usuario)
  await ponerleAjuste(mundo, uuid, PERMISO_PARA_PEDIR)
  try {
    return await pedirAnulacion(mundo, yo)
  } finally {
    await sacarleAjuste(mundo, uuid, PERMISO_PARA_PEDIR)
  }
}

const filaDelPedido = (mundo: Mundo, uuid: string) =>
  mundo.enLaBase('select * from autorizaciones where uuid = ?', [uuid])

const estadoDe = async (mundo: Mundo, uuid: string) =>
  datos(await (await mundo.como('supervision')).get(`${RAIZ}/${uuid}`), pedido).estado

const ver =
  (elegir: (contexto: Contexto) => Promise<string>): Escenario =>
  async (contexto) => {
    const uuid = await elegir(contexto)
    const pedir = async (id: string) => [await contexto.yo.get(`${RAIZ}/${id}`)]
    return {
      hacer: () => pedir(uuid),
      trajo: ([respuesta]) => respuesta !== undefined && datos(respuesta, pedido).uuid === uuid,
      oculto: {
        id: uuid,
        con: pedir,
        foto: () => filaDelPedido(contexto.mundo, uuid),
      },
    }
  }

const listar =
  (cual: 'mias' | 'pendientes', elegir: (contexto: Contexto) => Promise<string>): Escenario =>
  async (contexto) => {
    const uuid = await elegir(contexto)
    return {
      hacer: async () => [await contexto.yo.get(`${RAIZ}/${cual}?per_page=100`)],
      trajo: ([respuesta]) =>
        respuesta !== undefined && datos(respuesta, pedidos).some((uno) => uno.uuid === uuid),
    }
  }

const resolver =
  (como: 'aprobar' | 'rechazar', elegir: (contexto: Contexto) => Promise<string>): Escenario =>
  async (contexto) => {
    const uuid = await elegir(contexto)
    const pedir = async (id: string) => [
      await contexto.yo.post(`${RAIZ}/${id}/${como}`, { motivo: MOTIVO }),
    ]
    return {
      hacer: () => pedir(uuid),
      quedoHecho: async () => (await estadoDe(contexto.mundo, uuid)) !== 'pendiente',
      oculto: { id: uuid, con: pedir, foto: () => filaDelPedido(contexto.mundo, uuid) },
    }
  }

const deOtro = ({ mundo }: Contexto) => pedidoAjeno(mundo)
/** Hay alguna acción que se pueda dejar sin autorización: con una, la fila vuelve a contar. */
export const hayOpcional = async (mundo: Mundo) =>
  (await tiposDe(mundo)).some(({ se_puede_desactivar }) => se_puede_desactivar)

const tiposDe = async (mundo: Mundo) =>
  datos(await (await mundo.como('sistema')).get(`${RAIZ}/tipos`), tipos)

export const autorizaciones: Escenarios = {
  'autorizaciones-mias': listar('mias', pedidoPropio),
  'autorizaciones-pendientes': listar('pendientes', deOtro),
  'autorizacion-ver-propia': ver(pedidoPropio),
  'autorizacion-ver-ajena': ver(deOtro),
  'autorizacion-aprobar': resolver('aprobar', deOtro),
  'autorizacion-rechazar': resolver('rechazar', deOtro),
  'autorizacion-aprobar-propia': resolver('aprobar', pedidoPropio),
  'autorizacion-rechazar-propia': resolver('rechazar', pedidoPropio),
  'autorizaciones-tipos-ver': ({ yo }) =>
    Promise.resolve({
      hacer: async () => [await yo.get(`${RAIZ}/tipos`)],
      trajo: ([respuesta]) => respuesta !== undefined && datos(respuesta, tipos).length > 0,
    }),
  'autorizaciones-tipos-cambiar': cambiarTipo((uno) => !uno.se_puede_desactivar),
  'autorizaciones-tipos-cambiar-opcional': cambiarTipo((uno) => uno.se_puede_desactivar),
}

/**
 * Ninguna acción de esta entrega se puede apagar (DH-32). Vuelve sola a la grilla cuando un módulo
 * declare un manejador con sePuedeDesactivar() = true: se mira en cada corrida.
 */
export const SIN_OPCIONAL: NoCuenta = {
  noCuenta: 'sin acción opcional en esta entrega',
  porque:
    'ninguna acción de esta entrega se puede dejar sin autorización (sdr-final.md:168, tests/Modules/Identidad/Feature/AutorizacionesTest.php:271, DH-32)',
}

/** Prender o apagar que una acción pida autorización: la que se elige, o la que haya. */
function cambiarTipo(elegir: (tipo: z.infer<typeof tipos>[number]) => boolean): Escenario {
  return async ({ yo, mundo }) => {
    const lista = await tiposDe(mundo)
    const buscado = lista.find(elegir)
    const elegido = buscado ?? lista[0]
    if (elegido === undefined) throw new Error('No hay ninguna acción que pida autorización.')
    const { tipo, requiere } = elegido
    const poner = (cliente: Cliente, valor: boolean) =>
      cliente.put(`${RAIZ}/tipos/${tipo}`, { requiere: valor })
    const cambio = async () =>
      (await tiposDe(mundo)).some((uno) => uno.tipo === tipo && uno.requiere !== requiere)
    return {
      hacer: async () => [await poner(yo, !requiere)],
      quedoHecho: cambio,
      limpiar: async () => {
        if (await cambio()) await poner(await mundo.como('sistema'), requiere)
      },
      ...(buscado === undefined ? { siNoCuenta: SIN_OPCIONAL } : {}),
    }
  }
}
