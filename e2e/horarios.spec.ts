import { expect, test } from '@playwright/test'
import { perfilVendedor } from './support/fixtures'
import { responder, simularApi } from './support/mockApi'

const PREGUNTA = 'Con este horario nadie va a poder administrar. ¿Lo guardás igual?'

test('carga una franja, contesta la pregunta del servidor y el horario queda a la vista', async ({
  page,
}) => {
  const sesion = { ...perfilVendedor(), permisos: ['identidad.franjas'] }
  const rol = { uuid: 'rol-1', nombre: 'Rol de prueba', activo: true }
  let guardado: unknown = null
  await simularApi(page, {
    sesion,
    alEntrar: sesion,
    extra: {
      'GET /identidad/franjas': (route) =>
        responder(route, 200, {
          data: {
            roles: [{ ...rol, franjas: null, resumen: 'Cualquier horario' }],
            personas: [],
          },
        }),
      'GET /avisos/suscripciones/fuera_de_horario': (route) =>
        responder(route, 200, { data: { personas: [], roles: [], permisos: [] } }),
      'PUT /identidad/roles/rol-1/franja': (route, body) => {
        if (typeof body !== 'object' || body === null || !('confirmado' in body)) {
          return responder(route, 409, {
            message: PREGUNTA,
            errors: { confirmacion: { tipo: 'prueba', detalle: PREGUNTA } },
          })
        }
        guardado = body
        return responder(route, 200, {
          data: {
            roles: [{ ...rol, franjas: [], resumen: 'lunes a sábado de 08:00 a 18:00' }],
            personas: [],
          },
          message: 'Se guardó el horario. Rige desde ahora.',
        })
      },
    },
  })
  await page.goto('./horarios-de-acceso')
  await page.getByRole('button', { name: 'Cambiar el horario de Rol de prueba' }).click()
  const ventana = page.getByRole('dialog')
  await ventana.getByRole('radio', { name: 'Solo en estas franjas' }).check()
  await ventana.getByRole('checkbox', { name: 'Sábado' }).check()
  await ventana.getByRole('button', { name: 'Guardar el horario' }).click()
  await expect(ventana.getByText(PREGUNTA)).toBeVisible()
  await ventana.getByRole('button', { name: 'Sí, guardarlo igual' }).click()

  await expect(page.getByText('lunes a sábado de 08:00 a 18:00')).toBeVisible()
  expect(guardado).toEqual({
    franjas: [{ dias: [1, 2, 3, 4, 5, 6], desde: '08:00', hasta: '18:00' }],
    confirmado: true,
  })
})
