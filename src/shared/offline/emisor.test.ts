import { jsonResponse } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { baseLocal } from './base'
import { encolar, enviosDe, reintentarEnvio, sinEnviar } from './cola'
import { enviarPendientes } from './emisor'

const YO = 'usuario-1'
const recepcion = { id: 'r1', userId: YO, tipo: 'recepcion', titulo: 'Recepción', path: '/a' }
const conmigo = { 'GET /identidad/me': ok({ uuid: YO }) }

beforeEach(async () => {
  await (await baseLocal()).clear('envios')
})

it('envía lo pendiente con el identificador que nació en el equipo y lo saca de la cola', async () => {
  const llamadas = stubApi({ ...conmigo, 'POST /a': ok({}) })
  await encolar({ ...recepcion, cuerpo: { uuid: 'r1' } })

  expect(await enviarPendientes(YO)).toBe(1)
  expect(llamadas.find(({ clave }) => clave === 'POST /a')?.body).toEqual({ uuid: 'r1' })
  expect(await enviosDe(YO)).toEqual([])
})

it('sin señal queda pendiente y se reintenta más tarde, sin insistir enseguida', async () => {
  await encolar(recepcion)
  stubApi({
    ...conmigo,
    'POST /a': () => {
      throw new TypeError('sin red')
    },
  })
  await enviarPendientes(YO)

  const [envio] = await enviosDe(YO)
  expect(envio).toMatchObject({ estado: 'pendiente', intentos: 1, error: null })
  const llamadas = stubApi({ ...conmigo, 'POST /a': ok({}) })
  expect(await enviarPendientes(YO)).toBe(0)
  expect(llamadas).toEqual([])
  expect(await enviarPendientes(YO, true)).toBe(1)
})

it('si el servidor está caído también se reintenta: no se pide que lo mire la persona', async () => {
  stubApi({ ...conmigo, 'POST /a': () => jsonResponse(503, { message: 'Mantenimiento' }) })
  await encolar(recepcion)
  await enviarPendientes(YO)

  expect((await enviosDe(YO))[0]?.estado).toBe('pendiente')
})

it('lo que el servidor rechaza queda para revisar con su motivo, y nunca se descarta solo', async () => {
  const mensaje = 'El sector D-2 está completo.'
  stubApi({
    ...conmigo,
    'POST /a': () => jsonResponse(422, { message: mensaje, errors: { regla: ['sector_lleno'] } }),
  })
  await encolar(recepcion)
  await enviarPendientes(YO)

  expect((await enviosDe(YO))[0]).toMatchObject({ estado: 'requiere_atencion', error: mensaje })
  stubApi({ ...conmigo, 'POST /a': ok({}) })
  expect(await enviarPendientes(YO, true)).toBe(0)
  await reintentarEnvio('r1')
  expect(await enviarPendientes(YO)).toBe(1)
})

it('la foto espera a su recepción, aunque se haya sacado antes', async () => {
  const foto = { ...recepcion, id: 'f1', tipo: 'foto', path: '/fotos', dependeDe: 'r1' }
  await encolar(foto)
  await encolar(recepcion)
  const caida = stubApi({
    ...conmigo,
    'POST /a': () => jsonResponse(500, {}),
    'POST /fotos': ok({}),
  })
  await enviarPendientes(YO)
  expect(caida.map(({ clave }) => clave)).toEqual(['GET /identidad/me', 'POST /a'])

  const llamadas = stubApi({ ...conmigo, 'POST /a': ok({}), 'POST /fotos': ok({}) })
  expect(await enviarPendientes(YO, true)).toBe(2)
  expect(llamadas.map(({ clave }) => clave)).toEqual([
    'GET /identidad/me',
    'POST /a',
    'POST /fotos',
  ])
})

it('lo de una persona nunca se manda con la sesión de otra', async () => {
  await encolar(recepcion)
  const llamadas = stubApi({ 'GET /identidad/me': ok({ uuid: 'otra' }), 'POST /a': ok({}) })

  expect(await enviarPendientes(YO)).toBe(0)
  expect(await enviarPendientes('otra')).toBe(0)
  expect(llamadas.some(({ clave }) => clave === 'POST /a')).toBe(false)
  expect(await enviosDe(YO)).toHaveLength(1)
})

it('la foto de una recepción sin confirmar no cuenta como sin enviar ni se manda', async () => {
  await encolar({ ...recepcion, enCurso: true })
  const llamadas = stubApi(conmigo)

  await enviarPendientes(YO, true)
  expect(llamadas).toEqual([])
  expect(sinEnviar(await enviosDe(YO))).toEqual([])
})
