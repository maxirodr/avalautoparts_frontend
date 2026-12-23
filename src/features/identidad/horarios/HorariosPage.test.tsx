import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import type { Perfil } from '@/features/identidad/api/perfilSchema'
import { ok, stubApi } from '@/test/stubApi'
import { errorDeFranja } from './franjas'
import { HorariosPage } from './HorariosPage'

const rol = {
  uuid: 'rol-1',
  nombre: 'Vendedor',
  activo: true,
  franjas: null,
  resumen: 'Cualquier horario',
}
const horarios = { roles: [rol], personas: [{ uuid: 'per-1', nombre: 'Persona Prueba' }] }
const conHorario = {
  ...horarios,
  roles: [{ ...rol, franjas: [], resumen: 'lunes a viernes de 08:00 a 18:00' }],
}
const nadie = { tipo: 'fuera_de_horario', personas: [], roles: [], permisos: [] }
const administraHorarios: Perfil = { ...perfilDePrueba, permisos: ['identidad.franjas'] }
const PREGUNTA = 'Con este horario nadie va a poder administrar. ¿Lo guardás igual?'

afterEach(() => {
  vi.unstubAllGlobals()
})

async function abrirHorario() {
  renderWithProviders(<HorariosPage />, { perfil: administraHorarios })
  await userEvent.click(
    await screen.findByRole('button', { name: 'Cambiar el horario de Vendedor' }),
  )
}

describe('HorariosPage', () => {
  it('si el servidor pide confirmar muestra su pregunta y recién con el sí lo guarda', async () => {
    const respuestas = [
      jsonResponse(409, {
        message: PREGUNTA,
        errors: { confirmacion: { tipo: 'x', detalle: PREGUNTA } },
      }),
      jsonResponse(200, { data: conHorario, message: 'Se guardó el horario. Rige desde ahora.' }),
    ]
    const llamadas = stubApi({
      'GET /identidad/franjas': ok(horarios),
      'GET /avisos/suscripciones/fuera_de_horario': ok(nadie),
      'PUT /identidad/roles/rol-1/franja': () => respuestas.shift() ?? jsonResponse(500, {}),
    })
    await abrirHorario()
    await userEvent.click(screen.getByRole('radio', { name: 'Solo en estas franjas' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar el horario' }))
    expect(await screen.findByText(PREGUNTA)).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Sí, guardarlo igual' }))

    expect(await screen.findByText('Se guardó el horario. Rige desde ahora.')).toBeVisible()
    expect(screen.getByText('lunes a viernes de 08:00 a 18:00')).toBeVisible()
    const franjas = [{ dias: [1, 2, 3, 4, 5], desde: '08:00', hasta: '18:00' }]
    expect(llamadas.filter(({ clave }) => clave.startsWith('PUT')).map(({ body }) => body)).toEqual(
      [{ franjas }, { franjas, confirmado: true }],
    )
  })

  it('una franja mal cargada no se manda y dice qué falta', async () => {
    const llamadas = stubApi({
      'GET /identidad/franjas': ok(horarios),
      'GET /avisos/suscripciones/fuera_de_horario': ok(nadie),
    })
    await abrirHorario()
    await userEvent.click(screen.getByRole('radio', { name: 'Solo en estas franjas' }))
    await userEvent.clear(screen.getByLabelText('Hasta'))
    await userEvent.type(screen.getByLabelText('Hasta'), '07:00')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar el horario' }))

    expect(await screen.findByText(/tiene que ser después de la de entrada/)).toBeVisible()
    expect(llamadas.some(({ clave }) => clave.startsWith('PUT'))).toBe(false)
  })

  it('sin nadie elegido avisa a los administradores generales, y se elige a quién', async () => {
    const llamadas = stubApi({
      'GET /identidad/franjas': ok(horarios),
      'GET /avisos/suscripciones/fuera_de_horario': ok(nadie),
      'GET /avisos/suscripciones/fuera_de_horario/opciones': ok({
        ...nadie,
        personas: [{ uuid: 'per-1', nombre: 'Persona Prueba', activo: true }],
      }),
      'PUT /avisos/suscripciones/fuera_de_horario': ok(
        { ...nadie, personas: [{ uuid: 'per-1', nombre: 'Persona Prueba', activo: true }] },
        'Se guardó a quién le llega el aviso.',
      ),
    })
    renderWithProviders(<HorariosPage />, { perfil: administraHorarios })
    expect(await screen.findByText('Los administradores generales')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar a quién se avisa' }))
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('checkbox', { name: 'Persona Prueba' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Guardar a quién se avisa' }))

    expect(await screen.findByText('Se guardó a quién le llega el aviso.')).toBeVisible()
    expect(screen.getByText('Persona Prueba')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toEqual({
      personas: ['per-1'],
      roles: [],
      permisos: [],
    })
  })
})

describe('errorDeFranja', () => {
  it('acepta hasta las 24:00 y rechaza una que cruza la medianoche', () => {
    expect(errorDeFranja({ dias: [1], desde: '22:00', hasta: '24:00' })).toBeNull()
    expect(errorDeFranja({ dias: [1], desde: '22:00', hasta: '06:00' })).toMatch(/medianoche/)
    expect(errorDeFranja({ dias: [], desde: '08:00', hasta: '18:00' })).toBe(
      'Elegí al menos un día.',
    )
    expect(errorDeFranja({ dias: [1], desde: '8', hasta: '18:00' })).toMatch(/entrada/)
  })
})
