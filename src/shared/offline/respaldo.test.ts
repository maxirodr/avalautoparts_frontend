import { z } from 'zod'
import { ApiError, NetworkError } from '@/shared/api/apiErrors'
import { baseLocal } from './base'
import { borrarRespaldos, traerConRespaldo } from './respaldo'

const pedir = (traer: () => Promise<string>, userId = 'yo') =>
  traerConRespaldo({ userId, clave: 'lista', schema: z.string(), traer })
const sinSenal = () => Promise.reject(new NetworkError('sin señal'))

beforeEach(async () => {
  await (await baseLocal()).clear('respaldos')
})
afterEach(() => {
  vi.useRealTimers()
})

it('sin señal muestra lo último que se trajo, con la hora en que se guardó', async () => {
  expect(await pedir(() => Promise.resolve('datos'))).toEqual({ datos: 'datos', guardadoAt: null })
  const copia = await pedir(sinSenal)
  expect(copia.datos).toBe('datos')
  expect(copia.guardadoAt).toEqual(expect.any(Number))
})

it('pasadas las 12 horas la copia ya no sirve', async () => {
  await pedir(() => Promise.resolve('datos'))
  vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 12 * 60 * 60 * 1000 + 1)
  await expect(pedir(sinSenal)).rejects.toThrow('sin señal')
})

it('un error del servidor no se tapa con la copia', async () => {
  await pedir(() => Promise.resolve('datos'))
  await expect(pedir(() => Promise.reject(new ApiError(403, 'No podés')))).rejects.toThrow(
    'No podés',
  )
})

it('la copia de una persona no la ve otra, y se borra al cerrar sesión', async () => {
  await pedir(() => Promise.resolve('datos'))
  await expect(pedir(sinSenal, 'otra')).rejects.toThrow('sin señal')
  await borrarRespaldos('yo')
  await expect(pedir(sinSenal)).rejects.toThrow('sin señal')
})
