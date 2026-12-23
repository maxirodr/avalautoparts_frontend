import type { Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { ficha, preparar, subirPapel, tramiteEnviado } from './datos.ts'

const PLANILLA_FIRMADA = 'formulario_baja_firmado'

interface Faltante {
  tipo?: string
  sinCorreo?: boolean
  sinPlanilla?: boolean
}

/** Mandado al ente y esperando: con la casilla del registro y la planilla firmada, salvo lo que falte. */
async function esperandoAlEnte(mundo: Mundo, { tipo, sinCorreo, sinPlanilla }: Faltante = {}) {
  const { caso, tramite } = await tramiteEnviado(mundo, tipo === undefined ? {} : { tipo })
  if (sinCorreo !== true) {
    await preparar(mundo, (a) =>
      a.put(`/tramites/${tramite}/correo-registro`, { correo: 'registro@e2e.test' }),
    )
  }
  if (sinPlanilla !== true) await subirPapel(mundo, caso.uuid, PLANILLA_FIRMADA)
  return tramite
}

const reenviadoPor = (mundo: Mundo, tramite: string, medio: string) => async () =>
  (await ficha(mundo, tramite)).ultimo_reenvio?.medio === medio

/** Lo confirma la persona: el sistema manda la planilla firmada a la casilla del registro. */
const reenviar =
  (faltante: Faltante): Escenarios[string] =>
  async ({ yo, mundo }) => {
    const tramite = await esperandoAlEnte(mundo, faltante)
    return {
      hacer: async () => [await yo.post(`/tramites/${tramite}/reenviar`, { confirmar: true })],
      quedoHecho: reenviadoPor(mundo, tramite, 'correo'),
    }
  }

/** Ya lo mandaron por fuera del sistema y queda anotado. */
const anotarPorFuera =
  (tipo?: string): Escenarios[string] =>
  async ({ yo, mundo }) => {
    const tramite = await esperandoAlEnte(mundo, tipo === undefined ? {} : { tipo })
    return {
      hacer: async () => [await yo.post(`/tramites/${tramite}/reenviado-por-fuera`)],
      quedoHecho: reenviadoPor(mundo, tramite, 'por_fuera'),
    }
  }

export const reiterativo: Escenarios = {
  'reiterativo-reenviar': reenviar({}),
  'reenviar-sin-correo': reenviar({ sinCorreo: true }),
  'reenviar-sin-planilla': reenviar({ sinPlanilla: true }),
  'reenviar-ipv': reenviar({ tipo: 'ipv' }),
  'reiterativo-por-fuera': anotarPorFuera(),
  'por-fuera-ipv': anotarPorFuera('ipv'),
}
