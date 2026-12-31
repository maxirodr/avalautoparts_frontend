import type { Route } from '@playwright/test'
import { responder } from './mockApi'
import { campos, DESARMADOR, orden, PIEZAS, type OrdenSimulada } from './ordenesDatos'
import type { Mundo } from './ordenesSimuladas'

export const LIMITE = 3

/**
 * El pedido de desarme del servidor, simulado con sus reglas: el aviso de stock existente (422 hasta que llega
 * «seguir igual»), el límite de «cliente esperando» y el trámite sin finalizar, que dejan un pedido de autorización.
 */
export function pedidoSimulado(
  mandados: { clave: string; body: unknown }[],
  ordenes: OrdenSimulada[],
  mundo: Mundo,
) {
  let usadas = mundo.usadas ?? 0
  return (route: Route, body: unknown) => {
    const { uuid, ...pedido } = campos(body)
    mandados.push({ clave: 'POST /ordenes', body: pedido })
    if (mundo.paraCompactar === true) {
      return responder(route, 422, {
        message:
          'Ese vehículo ya está marcado listo para compactar: salió de la lista de los que se desarman.',
        errors: { regla: 'vehiculo_para_compactar' },
      })
    }
    const espera = pedido.pieza_uuid === PIEZAS.motor.uuid
    const yaHay = !espera && (mundo.stockDelCapot ?? null) !== null
    if (yaHay && pedido.seguir_igual !== true) {
      return responder(route, 422, {
        message:
          'Ya hay una pieza igual o equivalente en el depósito. Si la querés mandar a desarmar igual, confirmalo con «Seguir igual».',
        errors: { regla: 'stock_existente' },
      })
    }
    const urgente = pedido.cliente_esperando === true && usadas < LIMITE
    const pasoElLimite = pedido.cliente_esperando === true && !urgente
    if (urgente) usadas += 1
    const nueva = orden(String(uuid), espera ? 'motor' : 'capot', {
      estado: espera ? 'esperando_autorizacion' : 'pedida',
      esperando_autorizacion: espera,
      aviso_stock_omitido: yaHay,
      autorizaciones_pendientes: [
        ...(espera
          ? [
              {
                tipo: 'desarme_tramite_sin_finalizar',
                accion: 'Desarmar con el trámite sin finalizar',
                uuid: 'autorizacion-tramite',
              },
            ]
          : []),
        ...(pasoElLimite
          ? [
              {
                tipo: 'prioridad_sobre_limite',
                accion: 'Pasar el límite de «cliente esperando»',
                uuid: 'autorizacion-prioridad',
              },
            ]
          : []),
      ],
      cliente_esperando: urgente,
      nota: pedido.nota,
      cliente_nombre: pedido.cliente_nombre,
      consulta_uuid: pedido.consulta_uuid,
      dirigida_a: pedido.dirigida_a_uuid === DESARMADOR.uuid ? DESARMADOR : null,
      pedida_at: new Date().toISOString(),
    })
    ordenes.push(nueva)
    const mensaje = espera
      ? 'Pedido cargado. Espera la autorización del supervisor porque el trámite no está finalizado.'
      : 'Pedido enviado al predio.'
    return responder(route, 201, {
      data: nueva,
      message: pasoElLimite
        ? `${mensaje} Pasaste tu límite de «cliente esperando»: sale como normal hasta que un superior autorice la prioridad.`
        : mensaje,
    })
  }
}
