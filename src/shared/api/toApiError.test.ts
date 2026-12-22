import { ConflictError, NotFoundError, ThrottledError, ValidationError } from './apiErrors'
import { toApiError } from './toApiError'

const noHeaders = new Headers()

describe('toApiError', () => {
  it('conserva el mensaje del backend aunque mande errors en null, y un 404 es «no lo encontramos»', () => {
    const error = toApiError(
      404,
      { data: null, message: 'Recurso no encontrado.', errors: null },
      noHeaders,
    )

    expect(error).toBeInstanceOf(NotFoundError)
    expect(error.message).toBe('Recurso no encontrado.')
  })

  it('un 422 de regla de negocio conserva la regla y el mensaje para la persona', () => {
    const error = toApiError(
      422,
      { message: 'No podés entrar en esa sucursal.', errors: { regla: 'sucursal_no_permitida' } },
      noHeaders,
    )

    expect(error).toBeInstanceOf(ValidationError)
    expect(error).toMatchObject({
      rule: 'sucursal_no_permitida',
      message: 'No podés entrar en esa sucursal.',
      fieldErrors: {},
    })
  })

  it('un 422 de validación separa los mensajes por campo de la regla', () => {
    const error = toApiError(
      422,
      { message: 'Revisá los datos.', errors: { usuario: ['Falta el usuario.'], detalle: {} } },
      noHeaders,
    )

    expect(error).toMatchObject({ rule: null, fieldErrors: { usuario: ['Falta el usuario.'] } })
  })

  it('un 409 trae la versión vigente en el servidor', () => {
    const error = toApiError(
      409,
      { message: 'Otra pestaña guardó primero.', errors: { conflicto: 'version', version: 4 } },
      noHeaders,
    )

    expect(error).toBeInstanceOf(ConflictError)
    expect(error).toMatchObject({ version: 4 })
  })

  it('un 429 lee los segundos de espera del header Retry-After', () => {
    const error = toApiError(
      429,
      { message: 'Demasiados intentos. Esperá un minuto.' },
      new Headers({ 'Retry-After': '60' }),
    )

    expect(error).toBeInstanceOf(ThrottledError)
    expect(error).toMatchObject({
      retryAfterSeconds: 60,
      message: 'Demasiados intentos. Esperá un minuto.',
    })
  })
})
