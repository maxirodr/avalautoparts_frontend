import { expect, test } from '@playwright/test'
import { fotoDePrueba } from './support/foto'
import { perfilVendedor } from './support/fixtures'
import { responder, simularApi } from './support/mockApi'

const vehiculo = {
  uuid: 'caso-1',
  rp: 99001,
  dominio: 'ZZ999ZZ',
  marca: 'Volkswagen',
  modelo: 'Amarok',
  anio: 2016,
  ubicacion: 'Parque Industrial · D-2',
}
const sugerida = (uuid: string, nombre: string) => ({ uuid, nombre, con_documentacion: true })

test('confirma en una tanda lo que ve en el vehículo, con el estado y una foto', async ({
  page,
}) => {
  const llegaron: unknown[] = []
  let quedan = [sugerida('p-1', 'Capot'), sugerida('p-2', 'Faro derecho')]
  const perfil = { ...perfilVendedor(), permisos: ['stock.confirmar_pieza'] }
  await simularApi(page, {
    sesion: perfil,
    alEntrar: perfil,
    extra: {
      'GET /stock/piezas-sugeridas': (route) =>
        responder(route, 200, {
          data: [{ ...vehiculo, foto_url_miniatura: null, sugeridas: 2 }],
          meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 },
        }),
      'GET /stock/vehiculos/caso-1/piezas-sugeridas': (route) =>
        responder(route, 200, { data: { vehiculo: { ...vehiculo, fotos: [] }, piezas: quedan } }),
      'POST /stock/vehiculos/caso-1/confirmaciones': (route, body) => {
        llegaron.push(body)
        quedan = []
        return responder(route, 200, { data: { revisadas: 2 } })
      },
      'POST /stock/piezas/p-1/fotos': (route) => {
        llegaron.push('foto')
        return responder(route, 201, { data: { uuid: 'f-1' } })
      },
    },
  })
  await page.goto('./stock/piezas-sugeridas')
  await page.getByRole('link', { name: /RP 99001/ }).click()

  const capot = page.getByRole('listitem', { name: 'Capot' })
  await capot.getByRole('button', { name: 'Está', exact: true }).click()
  await capot.getByRole('button', { name: 'Muy bueno' }).click()
  await capot.getByLabel('Sacar foto').setInputFiles(fotoDePrueba)
  await expect(capot.getByText('Foto guardada.')).toBeVisible()
  await page
    .getByRole('listitem', { name: 'Faro derecho' })
    .getByRole('button', { name: 'No está' })
    .click()
  await page.getByRole('button', { name: 'Guardar 2 piezas de 2' }).click()

  await expect(page.getByText('Revisaste 2 piezas.')).toBeVisible()
  await expect(page.getByText('No quedan piezas por confirmar')).toBeVisible()
  expect(llegaron).toEqual([
    'foto',
    {
      piezas: [
        { uuid: 'p-1', resultado: 'confirmada', estado_conservacion: 'muy_bueno' },
        { uuid: 'p-2', resultado: 'descartada' },
      ],
    },
  ])
})
