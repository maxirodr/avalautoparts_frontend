import { z } from 'zod'
import {
  ApiError,
  NetworkError,
  ResponseShapeError,
  SessionExpiredError,
  ThrottledError,
} from '@/shared/api/apiErrors'
import { apiRequest } from '@/shared/api/httpClient'
import type { Envio } from './base'
import { cambiarEnvio, enviosDe, quitarEnvio } from './cola'

const ESPERAS_MS = [5_000, 15_000, 60_000, 300_000] as const

const esperaTras = (intentos: number) =>
  ESPERAS_MS[Math.min(intentos, ESPERAS_MS.length - 1)] ?? ESPERAS_MS[0]

type Resultado = 'enviado' | 'reintentar' | 'rechazado' | 'sin_senal'

function cuerpoDe({ cuerpo, foto }: Envio): unknown {
  if (foto === null) return cuerpo
  const datos = new FormData()
  datos.set('foto', new Blob([foto.bytes], { type: foto.mime }), foto.nombre)
  return datos
}

/** El servidor pudo no haberse enterado o estar caído: se reintenta. Lo demás lo mira la persona. */
function esPasajero(error: ApiError): boolean {
  return (
    error.status >= 500 || error instanceof ThrottledError || error instanceof ResponseShapeError
  )
}

async function enviarUno(envio: Envio): Promise<Resultado> {
  try {
    await apiRequest(envio.path, { method: 'POST', body: cuerpoDe(envio), schema: z.unknown() })
    await quitarEnvio(envio.id)
    return 'enviado'
  } catch (error: unknown) {
    if (error instanceof SessionExpiredError) return 'sin_senal'
    const sinSenal = error instanceof NetworkError
    if (!sinSenal && !(error instanceof ApiError)) throw error
    if (sinSenal || esPasajero(error)) {
      await cambiarEnvio(envio.id, {
        intentos: envio.intentos + 1,
        proximoIntentoAt: Date.now() + esperaTras(envio.intentos),
      })
      return sinSenal ? 'sin_senal' : 'reintentar'
    }
    await cambiarEnvio(envio.id, { estado: 'requiere_atencion', error: error.message })
    return 'rechazado'
  }
}

/** La sesión de este navegador es la de esa persona: en otra pestaña pudo entrar alguien más. */
async function esSuSesion(userId: string): Promise<boolean> {
  try {
    const { data } = await apiRequest('/identidad/me', { schema: z.object({ uuid: z.string() }) })
    return data.uuid === userId
  } catch {
    return false
  }
}

async function recorrer(userId: string, yaMismo: boolean): Promise<number> {
  const listo = ({ estado, proximoIntentoAt }: Envio) =>
    estado === 'pendiente' && (yaMismo || proximoIntentoAt <= Date.now())
  const pendientes = await enviosDe(userId)
  // Primero lo que no depende de nada: la foto se saca antes de confirmar su recepción.
  pendientes.sort((a, b) => Number(a.dependeDe !== null) - Number(b.dependeDe !== null))
  if (!pendientes.some(listo) || !(await esSuSesion(userId))) return 0

  const quedan = new Set(pendientes.map(({ id }) => id))
  let enviados = 0
  for (const envio of pendientes) {
    if (!listo(envio) || (envio.dependeDe !== null && quedan.has(envio.dependeDe))) continue
    const resultado = await enviarUno(envio)
    if (resultado === 'sin_senal') break
    if (resultado === 'enviado') {
      quedan.delete(envio.id)
      enviados += 1
    }
  }
  return enviados
}

let enMarcha: Promise<number> | null = null

/**
 * Manda lo pendiente de esa persona, de a uno y en orden (ADR-006 §3). Lo que está esperando para
 * reintentar se saltea, salvo `yaMismo` (volvió la señal o lo pidió la persona). Devuelve cuántos
 * salieron. Con dos pestañas abiertas manda una sola.
 */
export function enviarPendientes(userId: string, yaMismo = false): Promise<number> {
  enMarcha ??= conCandado(() => recorrer(userId, yaMismo)).finally(() => {
    enMarcha = null
  })
  return enMarcha
}

async function conCandado(tarea: () => Promise<number>): Promise<number> {
  if (!('locks' in navigator)) return tarea()
  return navigator.locks.request('aval-envios', { ifAvailable: true }, (candado) =>
    candado === null ? 0 : tarea(),
  )
}
