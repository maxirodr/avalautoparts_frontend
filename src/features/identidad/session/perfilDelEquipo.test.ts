import { NetworkError, SessionExpiredError } from '@/shared/api/apiErrors'
import { perfilDePrueba } from '@/test/renderWithProviders'
import { olvidarPerfil, perfilConRespaldo, recordarPerfil } from './perfilDelEquipo'

const sinSenal = () => Promise.reject(new NetworkError('sin señal'))

beforeEach(() => {
  localStorage.clear()
})

it('sin señal abre con la última persona que usó el equipo', async () => {
  recordarPerfil(perfilDePrueba)
  expect(await perfilConRespaldo(sinSenal)).toEqual(perfilDePrueba)
})

it('con el turno vencido no abre sin señal', async () => {
  recordarPerfil({ ...perfilDePrueba, turno_vence_at: '2020-01-01T00:00:00-03:00' })
  await expect(perfilConRespaldo(sinSenal)).rejects.toThrow('sin señal')
})

it('si cerró la sesión o el servidor la da por vencida, no queda nada para abrir', async () => {
  recordarPerfil(perfilDePrueba)
  olvidarPerfil()
  await expect(perfilConRespaldo(sinSenal)).rejects.toThrow('sin señal')

  recordarPerfil(perfilDePrueba)
  const vencida = () => Promise.reject(new SessionExpiredError(401, 'Venció'))
  await expect(perfilConRespaldo(vencida)).rejects.toThrow('Venció')
  await expect(perfilConRespaldo(sinSenal)).rejects.toThrow('sin señal')
})
