import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { CompactarDesdeElPatio } from './CompactarDesdeElPatio'
import { detalleLimpio, detallePartido, marca } from './compactacionDePrueba'

const montar = (caso: string, ...permisos: Permission[]) =>
  renderWithProviders(
    <CompactarDesdeElPatio caso={caso} nombre="RP 99001" dondeEsta="Zona A · Sector 3" />,
    { perfil: { ...perfilDePrueba, permisos } },
  )
const SI = 'Sí, marcarlo listo para compactar'

it('sin el permiso de marcar no aparece la opción', () => {
  stubApi({})
  montar('caso-1', 'predio.cambiar_ubicacion')
  expect(screen.queryByRole('button', { name: 'Compactar RP 99001' })).toBeNull()
})

it('desde el patio pregunta si está seguro y no deja seguir sin el motivo, aunque no le quede nada puesto', async () => {
  const llamadas = stubApi({
    'GET /stock/compactaciones/vehiculos/caso-1': ok(detalleLimpio),
    'POST /stock/compactaciones/vehiculos/caso-1': ok(
      { ...marca, via: 'patio', motivo: 'El galpón está cerrado' },
      'Quedó listo para compactar. Sigue ocupando su lugar hasta que se lo lleven.',
    ),
  })
  montar('caso-1', 'stock.compactar')
  await userEvent.click(screen.getByRole('button', { name: 'Compactar RP 99001' }))
  const ventana = within(screen.getByRole('dialog', { name: '¿Está seguro de compactarlo?' }))
  await userEvent.click(await ventana.findByRole('button', { name: SI }))
  expect(
    await ventana.findByText('Decí por qué se compacta: el motivo queda registrado.'),
  ).toBeVisible()
  expect(llamadas.some(({ clave }) => clave.startsWith('POST'))).toBe(false)

  await userEvent.type(ventana.getByLabelText('Por qué se compacta'), 'El galpón está cerrado')
  await userEvent.click(ventana.getByRole('button', { name: SI }))
  expect(
    await screen.findByText('Sigue ocupando su lugar (Zona A · Sector 3) hasta que se lo lleven.'),
  ).toBeVisible()
  expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toEqual({
    desde: 'patio',
    estructura: null,
    confirmada: true,
    motivo: 'El galpón está cerrado',
  })
})

it('del vehículo partido hay que elegir la parte antes de confirmar', async () => {
  const llamadas = stubApi({
    'GET /stock/compactaciones/vehiculos/caso-3': ok(detallePartido),
    'POST /stock/compactaciones/vehiculos/caso-3': ok(marca, 'Quedó listo para compactar.'),
  })
  montar('caso-3', 'stock.compactar')
  await userEvent.click(screen.getByRole('button', { name: 'Compactar RP 99001' }))
  const ventana = within(screen.getByRole('dialog', { name: '¿Está seguro de compactarlo?' }))
  const parte = await ventana.findByLabelText('Qué parte se compacta')
  expect(ventana.queryByRole('button', { name: SI })).toBeNull()
  await userEvent.selectOptions(parte, 'Chasis · Zona C · Sector 2')
  await userEvent.type(ventana.getByLabelText('Por qué se compacta'), 'Ya no sirve')
  await userEvent.click(ventana.getByRole('button', { name: SI }))
  expect(await screen.findByText('Quedó listo para compactar.')).toBeVisible()
  expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toMatchObject({
    desde: 'patio',
    estructura: 'estructura-chasis',
  })
})
