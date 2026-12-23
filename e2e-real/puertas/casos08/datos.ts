import { z } from 'zod'
import { datos } from '../../../scripts/puerta/cliente.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { administracion, casoNuevo, conPapel, hoy } from '../casos/datos.ts'

const referencia = z.object({ uuid: z.string() })
export const expedienteSchema = z.object({
  camino: z.object({ valor: z.string() }).nullable(),
  registro: z.string().nullable(),
  venta: z.unknown().nullable(),
  denuncia: z.unknown().nullable(),
  denuncia_requerida: z.boolean().nullable(),
  vuelve_a_la_baja: z.unknown().nullable(),
  transferencias: z.array(z.object({ tipo: z.object({ valor: z.string() }) })),
  compras: z.array(referencia),
  tramites: z.array(referencia.extend({ pendiente: z.boolean() })),
  exencion: z
    .object({
      estado: z.object({ valor: z.string() }),
      cuotas: z.array(z.object({ cuota: z.string() })),
    })
    .nullable(),
  tenencias: z.array(
    referencia.extend({
      tipo: z.object({ valor: z.string() }),
      hasta: z.string().nullable(),
      seguros: z.array(referencia),
    }),
  ),
  cuotas: z.array(referencia.extend({ periodo: z.string(), pagada: z.boolean() })),
  multas: z.array(referencia),
})
export type Expediente = z.infer<typeof expedienteSchema>

const provincias = z.object({ provincias: z.array(z.object({ id: z.number() })) })

export const leer08 = async (mundo: Mundo, caso: string) =>
  datos(await (await administracion(mundo)).get(`/casos08/${caso}`), expedienteSchema)

export async function provincia(mundo: Mundo): Promise<number> {
  const [una] = datos(
    await (await administracion(mundo)).get('/casos/opciones'),
    provincias,
  ).provincias
  if (una === undefined) throw new Error('No hay provincias cargadas.')
  return una.id
}

export async function datosDeEntrada(mundo: Mundo) {
  return {
    registro: 'Registro Ficticio 1',
    provincia_id: await provincia(mundo),
    ente: 'provincia',
    lleva_factura: true,
    factura_determinada: true,
  }
}

type Etapa = 'nuevo' | 'con-datos' | 'de-aval' | 'vendido'
const ORDEN: Etapa[] = ['nuevo', 'con-datos', 'de-aval', 'vendido']

/**
 * Un 08 propio de la celda, llevado por Administración hasta la etapa que la acción necesita:
 * con los datos de entrada (lleva factura), a nombre de Aval (y con su exención) o ya vendido.
 */
export async function un08(mundo: Mundo, unico: string, etapa: Etapa = 'nuevo') {
  const caso = await casoNuevo(mundo, unico, 'formulario_08')
  const admin = await administracion(mundo)
  const hasta = ORDEN.indexOf(etapa)
  const hacer = async (respuesta: ReturnType<typeof admin.get>) => {
    datos(await respuesta, z.unknown())
  }
  if (hasta >= 1) await hacer(admin.put(`/casos08/${caso}/datos`, await datosDeEntrada(mundo)))
  if (hasta >= 2) {
    const radicacion = { registro: 'Registro Ficticio 2', provincia_id: await provincia(mundo) }
    const transferencia = { tipo: 'a_aval', ente: 'provincia', fecha: hoy(), ...radicacion }
    await hacer(
      admin.mandarFormulario(`/casos08/${caso}/transferencias`, conPapel(aTexto(transferencia))),
    )
  }
  if (hasta >= 3) {
    const venta = conPapel({ comprador: `Cliente ${unico}`, fecha: hoy() })
    await hacer(admin.mandarFormulario(`/casos08/${caso}/venta`, venta))
  }
  return caso
}

export const aTexto = (campos: Record<string, string | number>) =>
  Object.fromEntries(Object.entries(campos).map(([clave, valor]) => [clave, String(valor)]))
