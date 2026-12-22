import { describe, expect, it } from 'vitest'
import { juzgar, type Intento, type Llamada } from './veredicto.ts'

const llamada = (codigo: number, mas: Partial<Llamada> = {}): Llamada => ({
  codigo,
  regla: null,
  sinDatos: false,
  ...mas,
})
const intento = (mas: Partial<Intento>): Intento => ({
  esperado: 'si',
  llamadas: [llamada(200)],
  tuvoEfecto: true,
  conSesion: true,
  regla: undefined,
  respuestas: undefined,
  conAjeno: false,
  oculto: undefined,
  ...mas,
})
const estado = (mas: Partial<Intento>) => juzgar(intento(mas)).estado

describe('lo que tiene que poder', () => {
  it('pasa solo si salió bien y el efecto se comprobó', () => {
    expect(estado({})).toBe('hizo')
    expect(estado({ tuvoEfecto: false })).toBe('falla')
  })
  it.each([302, 401, 403, 404, 409, 422, 500])('un %i es falla', (codigo) => {
    expect(estado({ llamadas: [llamada(codigo)] })).toBe('falla')
  })
  it('con varias llamadas, tienen que salir bien todas', () => {
    expect(estado({ llamadas: [llamada(200), llamada(403)] })).toBe('falla')
  })
  it('sin ninguna llamada queda sin probar', () => {
    expect(estado({ llamadas: [] })).toBe('sin probar')
  })
})

describe('lo que no tiene que poder', () => {
  const no = { esperado: 'no', tuvoEfecto: false } as const
  it('un 403 es el rechazo correcto', () => {
    expect(estado({ ...no, llamadas: [llamada(403)] })).toBe('rechazado')
  })
  it.each([200, 302, 419, 422, 429, 500])('un %i no es un rechazo', (codigo) => {
    expect(estado({ ...no, llamadas: [llamada(codigo)] })).toBe('falla')
  })
  it('un 404 donde se espera 401 o 403 es falla', () => {
    expect(estado({ ...no, llamadas: [llamada(404)] })).toBe('falla')
  })
  it('un 401 vale para quien no tiene sesión, no para quien la tiene', () => {
    expect(estado({ ...no, conSesion: false, llamadas: [llamada(401)] })).toBe('rechazado')
    expect(estado({ ...no, llamadas: [llamada(401)] })).toBe('falla')
  })
  it('un 403 que igual hizo el cambio es falla', () => {
    expect(estado({ ...no, tuvoEfecto: true, llamadas: [llamada(403)] })).toBe('falla')
  })
})

describe('lo que frena una regla', () => {
  const regla = { esperado: 'regla', regla: 'rol_fijo', tuvoEfecto: false } as const
  it('pasa con 422 y el código exacto', () => {
    const llamadas = [llamada(422, { regla: 'rol_fijo' })]
    expect(estado({ ...regla, llamadas })).toBe('frenado por regla')
    expect(estado({ ...regla, llamadas, tuvoEfecto: true })).toBe('falla')
  })
  it('un 422 por otra cosa o un 403 es falla', () => {
    expect(estado({ ...regla, llamadas: [llamada(422)] })).toBe('falla')
    expect(estado({ ...regla, llamadas: [llamada(422, { regla: 'otra' })] })).toBe('falla')
    expect(estado({ ...regla, llamadas: [llamada(403)] })).toBe('falla')
  })
  it('sin el código en la fila, falla aunque la respuesta sea la correcta', () => {
    const llamadas = [llamada(422, { regla: 'rol_fijo' })]
    expect(estado({ ...regla, regla: undefined, llamadas })).toBe('falla')
  })
})

describe('lo que tiene que venir vacío', () => {
  const vacio = { esperado: 'vacio', tuvoEfecto: false } as const
  it('pasa con 200 y sin datos', () => {
    expect(estado({ ...vacio, llamadas: [llamada(200, { sinDatos: true })] })).toBe('vacio')
  })
  it('con datos o con otro código es falla', () => {
    expect(estado({ ...vacio, llamadas: [llamada(200)] })).toBe('falla')
    expect(estado({ ...vacio, llamadas: [llamada(403)] })).toBe('falla')
  })
})

describe('lo que actúa solo sobre lo propio', () => {
  const propio = {
    esperado: 'propio',
    respuestas: [200, 403],
    conAjeno: true,
    tuvoEfecto: false,
  } as const
  const conRespuestas = (mas: Partial<Intento>) =>
    estado({ ...propio, respuestas: [...propio.respuestas], ...mas })
  it('pasa si respondió lo aceptado y lo ajeno no se vio ni cambió', () => {
    expect(conRespuestas({})).toBe('solo lo propio')
    expect(conRespuestas({ llamadas: [llamada(403)] })).toBe('solo lo propio')
  })
  it('es falla si lo ajeno se vio o cambió', () => {
    expect(conRespuestas({ tuvoEfecto: true })).toBe('falla')
  })
  it('es falla con otro código, sin la lista de respuestas o sin algo ajeno puesto antes', () => {
    expect(conRespuestas({ llamadas: [llamada(409)] })).toBe('falla')
    expect(conRespuestas({ respuestas: undefined })).toBe('falla')
    expect(conRespuestas({ conAjeno: false })).toBe('falla')
  })
})

describe('lo ajeno que tiene que verse como inexistente', () => {
  const igual = { diferencia: null, quedoIgual: true }
  const oculto: Partial<Intento> = {
    esperado: 'oculto',
    llamadas: [llamada(404)],
    tuvoEfecto: false,
    oculto: igual,
  }
  it('pasa con 404, igual al id que no existe y sin tocar lo ajeno', () => {
    expect(estado(oculto)).toBe('oculto')
  })
  it('sin el id que no existe para comparar es falla', () => {
    expect(estado({ ...oculto, oculto: undefined })).toBe('falla')
  })
  it('si responde distinto que al id que no existe es falla', () => {
    expect(estado({ ...oculto, oculto: { ...igual, diferencia: '403 contra 404' } })).toBe('falla')
  })
  it('si lo ajeno cambió o se mostró es falla', () => {
    expect(estado({ ...oculto, oculto: { ...igual, quedoIgual: false } })).toBe('falla')
    expect(estado({ ...oculto, tuvoEfecto: true })).toBe('falla')
  })
  it('un 403 igual al del id que no existe no alcanza: tiene que ser 404', () => {
    expect(estado({ ...oculto, llamadas: [llamada(403)] })).toBe('falla')
  })
})
