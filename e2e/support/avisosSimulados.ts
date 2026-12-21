import type { Route } from '@playwright/test'
import { responder } from './mockApi'

/** Una bandeja inventada con dos avisos sin leer; marcar los cambia, como en el servidor. */
export function manejadoresDeAvisos() {
  const avisos = ['Primer aviso de prueba', 'Segundo aviso de prueba'].map((titulo, indice) => ({
    uuid: `avi-${indice + 1}`,
    tipo: 'prueba',
    titulo,
    cuerpo: 'Un aviso inventado.',
    sujeto: { tipo: 'prueba', uuid: 'suj-1' },
    leido: false,
    leido_at: null,
    created_at: '2026-10-06T10:12:00Z',
  }))
  const sinLeer = () => avisos.filter(({ leido }) => !leido)
  return {
    'GET /avisos/resumen': (route: Route) =>
      responder(route, 200, { data: { no_leidos: sinLeer().length, ultimos: avisos } }),
    'GET /avisos': (route: Route) => {
      const solo = new URL(route.request().url()).searchParams.get('no_leidos') === '1'
      const data = solo ? sinLeer() : avisos
      return responder(route, 200, {
        data,
        meta: { current_page: 1, per_page: 25, total: data.length, last_page: 1 },
      })
    },
    'POST /avisos/avi-1/leido': (route: Route) => {
      for (const aviso of avisos) if (aviso.uuid === 'avi-1') aviso.leido = true
      return responder(route, 200, { data: null, message: 'Aviso leído.' })
    },
    'POST /avisos/leidos': (route: Route) => {
      const marcados = sinLeer().length
      for (const aviso of avisos) aviso.leido = true
      return responder(route, 200, {
        data: { marcados },
        message: 'Marcaste todos tus avisos como leídos.',
      })
    },
  }
}
