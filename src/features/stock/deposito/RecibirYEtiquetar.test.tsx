import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import type { PiezaDeDeposito } from './depositoApi'
import { depositoDePrueba, piezaDePrueba, REGLA_OBLEA_AJENA } from './depositoDePrueba'
import { RecibirYEtiquetar } from './RecibirYEtiquetar'

const OBLEA = '/stock/piezas/pieza-1/oblea'
const UBICACION = 'POST /stock/piezas/pieza-1/ubicacion'
const pegada: PiezaDeDeposito = {
  ...piezaDePrueba,
  oblea: { numero: 'ZZ00000011', pegada: true, perdida: false, se_puede_pegar: true },
}

function abrir(pieza: PiezaDeDeposito = piezaDePrueba, permisos = { ubica: true, pega: true }) {
  const onListo = vi.fn()
  renderWithProviders(
    <RecibirYEtiquetar pieza={pieza} deposito={depositoDePrueba} {...permisos} onListo={onListo} />,
    { perfil: perfilDePrueba },
  )
  return onListo
}
const confirmar = () => userEvent.click(screen.getByRole('button', { name: 'Confirmar y ubicar' }))
const posts = (llamadas: readonly { clave: string }[]) =>
  llamadas.filter(({ clave }) => clave.startsWith('POST')).map(({ clave }) => clave)

it('pega la oblea leída y ubica la pieza con su estado, aunque la estantería no tenga lugares libres', async () => {
  const llamadas = stubApi({
    [`POST ${OBLEA}`]: ok({ numero: 'ZZ00000011', pegada: true }, 'Oblea pegada.'),
    [UBICACION]: ok({ uuid: 'pieza-1', estanteria: 'Estante 7' }, 'Quedó en Estante 7.'),
  })
  const onListo = abrir()
  expect(
    within(screen.getByRole('region', { name: 'La pieza' })).getByText('RP 99001'),
  ).toBeVisible()
  expect(screen.getByLabelText('Etiquetada: todavía no')).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText('Leer o tipear la oblea'), 'ZZ00000011')
  await userEvent.selectOptions(
    screen.getByLabelText('Su lugar en la estantería'),
    'Estante 7 · 0 libres',
  )
  await userEvent.selectOptions(screen.getByLabelText('Estado'), 'Bueno')
  await userEvent.type(screen.getByLabelText('Observación'), 'Un raspón')
  await confirmar()
  await vi.waitFor(() => {
    expect(onListo).toHaveBeenCalledWith('Quedó en Estante 7.')
  })
  const [oblea, ubicacion] = llamadas.filter(({ clave }) => clave.startsWith('POST'))
  // Cada intento de pegado viaja con su uuid: repetirlo no la pega dos veces.
  expect(JSON.stringify(oblea?.body)).toMatch(/^\{"codigo":"ZZ00000011","uuid":"[0-9a-f-]{36}"\}$/)
  expect(ubicacion?.body).toEqual({
    estanteria: 'est-1',
    estado_conservacion: 'bueno',
    observacion: 'Un raspón',
  })
})

it('si la oblea leída no es la de la pieza, muestra el motivo al lado y no la ubica', async () => {
  const llamadas = stubApi({ [`POST ${OBLEA}`]: () => jsonResponse(422, REGLA_OBLEA_AJENA) })
  const onListo = abrir()
  await userEvent.type(screen.getByLabelText('Leer o tipear la oblea'), 'ZZ00000012')
  await userEvent.selectOptions(screen.getByLabelText('Su lugar en la estantería'), 'Al fondo')
  await confirmar()
  expect(await screen.findByText(REGLA_OBLEA_AJENA.message)).toBeInTheDocument()
  expect(screen.getByLabelText('Leer o tipear la oblea')).toBeInvalid()
  expect(posts(llamadas)).toEqual([`POST ${OBLEA}`])
  expect(onListo).not.toHaveBeenCalled()
})

it('con la oblea ya pegada, si el lugar se rechaza no vuelve a pegarla al reintentar', async () => {
  const rechazo = {
    message: 'Esa estantería es de otro depósito.',
    errors: { regla: 'pieza_en_otro_lugar' },
  }
  let intentos = 0
  const llamadas = stubApi({
    [`POST ${OBLEA}`]: ok({ numero: 'ZZ00000011', pegada: true }, 'Oblea pegada.'),
    [UBICACION]: () =>
      ++intentos === 1
        ? jsonResponse(422, rechazo)
        : jsonResponse(200, { data: { uuid: 'pieza-1', estanteria: 'Al fondo' } }),
  })
  abrir()
  await userEvent.type(screen.getByLabelText('Leer o tipear la oblea'), 'ZZ00000011')
  await userEvent.selectOptions(screen.getByLabelText('Su lugar en la estantería'), 'Al fondo')
  await confirmar()
  expect(await screen.findByText(rechazo.message)).toBeInTheDocument()
  await confirmar()
  await vi.waitFor(() => {
    expect(posts(llamadas)).toEqual([`POST ${OBLEA}`, UBICACION, UBICACION])
  })
})

it('quien solo pega obleas no elige estantería: lee la oblea y la pega', async () => {
  const llamadas = stubApi({
    [`POST ${OBLEA}`]: ok({ numero: 'ZZ00000011', pegada: true }, 'Oblea pegada.'),
  })
  const onListo = abrir(piezaDePrueba, { ubica: false, pega: true })
  expect(screen.queryByLabelText('Su lugar en la estantería')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Pegar la oblea' }))
  expect(await screen.findByText('Escaneá la oblea o tipeá su número.')).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText('Leer o tipear la oblea'), 'ZZ00000011')
  await userEvent.click(screen.getByRole('button', { name: 'Pegar la oblea' }))
  await vi.waitFor(() => {
    expect(onListo).toHaveBeenCalledWith('Oblea pegada.')
  })
  expect(posts(llamadas)).toEqual([`POST ${OBLEA}`])
})

it('la oblea perdida pide el motivo y deja el aviso del servidor', async () => {
  const aviso = 'Quedó registrada: la pieza queda solo para venta directa.'
  const llamadas = stubApi({ [`POST ${OBLEA}/perdida`]: ok({ uuid: 'pieza-1' }, aviso) })
  abrir()
  expect(screen.queryByRole('button', { name: 'La oblea estaba en otra pieza' })).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'La oblea se perdió' }))
  const ventana = within(screen.getByRole('dialog'))
  await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
  expect(await ventana.findByText('Contalo en pocas palabras.')).toBeInTheDocument()
  await userEvent.type(ventana.getByLabelText('Qué pasó'), 'Se despegó y se rompió')
  await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
  expect(await screen.findByText(aviso)).toBeInTheDocument()
  expect(llamadas.find(({ clave }) => clave.endsWith('/perdida'))?.body).toEqual({
    motivo: 'Se despegó y se rompió',
  })
})

it('la pieza equivocada se corrige con su motivo, solo cuando la oblea ya está pegada', async () => {
  const aviso = 'Quedó anotado en la historia de la pieza.'
  const llamadas = stubApi({ [`POST ${OBLEA}/correccion`]: ok({ uuid: 'pieza-1' }, aviso) })
  abrir(pegada)
  expect(screen.getByText('Ya está pegada.')).toBeInTheDocument()
  expect(screen.queryByLabelText('Leer o tipear la oblea')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'La oblea estaba en otra pieza' }))
  await userEvent.type(screen.getByLabelText('Cómo se corrigió'), 'Se rotuló de nuevo')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
  expect(await screen.findByText(aviso)).toBeInTheDocument()
  expect(posts(llamadas)).toEqual([`POST ${OBLEA}/correccion`])
})

it('cuando el trámite todavía no lo habilita, dice en qué paso está y no pide la oblea', () => {
  stubApi({})
  abrir({
    ...piezaDePrueba,
    habilitacion: 'pendiente',
    paso_tramite: 'Enviado al ente',
    oblea: { numero: 'ZZ00000011', pegada: false, perdida: false, se_puede_pegar: false },
  })
  expect(screen.getByText(/El trámite está en: Enviado al ente\./)).toBeInTheDocument()
  expect(screen.queryByLabelText('Leer o tipear la oblea')).not.toBeInTheDocument()
})

it('la pieza sin documentación se identifica por su RP y la de oblea perdida avisa que es de venta directa', () => {
  stubApi({})
  const sinPapeles = {
    ...piezaDePrueba,
    con_documentacion: false,
    oblea: null,
    identificacion: 'RP 99001',
  }
  const { unmount } = renderWithProviders(
    <RecibirYEtiquetar
      pieza={sinPapeles}
      deposito={depositoDePrueba}
      ubica
      pega
      onListo={vi.fn()}
    />,
    { perfil: perfilDePrueba },
  )
  expect(screen.getByText('Sin documentación · RP 99001')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'La oblea se perdió' })).not.toBeInTheDocument()
  unmount()
  abrir({
    ...piezaDePrueba,
    solo_venta_directa: true,
    oblea: { numero: 'ZZ00000011', pegada: false, perdida: true, se_puede_pegar: false },
  })
  expect(screen.getByText('Solo para venta directa.')).toBeInTheDocument()
  expect(screen.getByText('Se perdió: queda registrada.')).toBeInTheDocument()
})
