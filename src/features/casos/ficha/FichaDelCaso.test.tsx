import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Permission } from '@/app/permissions/permission'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { fichaDelCaso, opcionesDeCasos } from '../casosDePrueba'
import type { FichaDelCaso } from '../api/fichaApi'
import { DocumentosTab } from './DocumentosTab'
import { FichaDelCasoLayout } from './FichaDelCasoLayout'
import { FichaTab } from './FichaTab'

afterEach(() => {
  vi.unstubAllGlobals()
})

const TODOS: Permission[] = ['casos.ver', 'casos.crear', 'casos.editar', 'casos.documentos']

function abrir(tab: 'ficha' | 'documentos', permisos = TODOS) {
  renderWithProviders(<FichaDelCasoLayout />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/casos/:uuid',
    entry: '/casos/caso-1',
    children: tab === 'ficha' ? <FichaTab /> : <DocumentosTab />,
  })
}
const conFicha = (cambios: Partial<FichaDelCaso> = {}) => ({
  'GET /casos/caso-1': ok({ ...fichaDelCaso, ...cambios }),
  'GET /casos/opciones': ok(opcionesDeCasos),
})

describe('La ficha del caso', () => {
  it('muestra el RP, el paso a paso y qué falta para cerrarlo', async () => {
    stubApi(conFicha())
    abrir('ficha')

    expect(await screen.findByRole('heading', { level: 1, name: 'RP 4005' })).toBeVisible()
    const paso = (nombre: string) =>
      screen.getAllByRole('listitem').find((item) => item.textContent.startsWith(nombre))
    expect(paso('Retiro y traslado')).toHaveTextContent('Listo')
    expect(paso('Trámite finalizado')).toHaveTextContent('Falta')
    expect(paso('Factura del proveedor')).toHaveTextContent('Sin cargar')
    expect(screen.getByRole('region', { name: 'Lo que falta' })).toHaveTextContent(
      'Factura del proveedor',
    )
  })

  it('el que está por identificar se completa; quien no puede, no ve el botón', async () => {
    stubApi(
      conFicha({
        rp: null,
        estado: { valor: 'por_identificar', etiqueta: 'Por identificar', color: null },
      }),
    )
    abrir('ficha')
    expect(await screen.findByRole('link', { name: 'Completar el caso' })).toHaveAttribute(
      'href',
      '/casos/caso-1/completar',
    )
    expect(screen.queryByRole('link', { name: 'Corregir los datos' })).toBeNull()
  })

  it('los documentos dicen quién los subió y cuáles faltan; se sube uno con su tipo', async () => {
    const llamadas = stubApi({
      ...conFicha(),
      'POST /casos/caso-1/documentos': ok(
        fichaDelCaso.documentos[0],
        'El documento quedó guardado.',
      ),
    })
    abrir('documentos')
    const tabla = await screen.findByRole('table', { name: 'Documentos del caso' })
    expect(within(tabla).getByRole('row', { name: /Factura del proveedor/ })).toHaveTextContent(
      'Falta',
    )
    expect(within(tabla).getByRole('row', { name: /Título/ })).toHaveTextContent('Persona Prueba')

    await userEvent.click(screen.getByRole('button', { name: 'Subir un documento' }))
    const ventana = screen.getByRole('dialog')
    await userEvent.click(within(ventana).getByRole('button', { name: 'Subir' }))
    expect(await within(ventana).findByText('Elegí el archivo.')).toBeVisible()

    await userEvent.selectOptions(within(ventana).getByLabelText('Qué documento es'), 'titulo')
    await userEvent.upload(
      within(ventana).getByLabelText('Archivo'),
      new File(['%PDF'], 'titulo.pdf', { type: 'application/pdf' }),
    )
    await userEvent.click(within(ventana).getByRole('button', { name: 'Subir' }))
    expect(await screen.findByText('El documento quedó guardado.')).toBeVisible()
    expect(llamadas.some(({ clave }) => clave === 'POST /casos/caso-1/documentos')).toBe(true)
  })

  it('la foto se encuadra a 3×2 con el recorte elegido', async () => {
    const llamadas = stubApi({
      ...conFicha(),
      'PUT /casos/caso-1/fotos/foto-1/encuadre': ok(fichaDelCaso.fotos[0], 'Quedó encuadrada.'),
    })
    abrir('documentos')
    await userEvent.click(await screen.findByRole('button', { name: 'Encuadrar la foto 1' }))
    const original = screen.getByRole('img', { name: 'La foto original' })
    Object.defineProperty(original, 'naturalWidth', { value: 3000 })
    Object.defineProperty(original, 'naturalHeight', { value: 4000 })
    fireEvent.load(original)
    fireEvent.change(screen.getByRole('slider', { name: 'Arriba o abajo' }), {
      target: { value: '0' },
    })
    await userEvent.click(screen.getByRole('button', { name: 'Usar este recorte' }))

    expect(await screen.findByText('Quedó encuadrada.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toEqual({
      recorte: { x: 0, y: 0, ancho: 3000, alto: 2000 },
    })
  })

  it('quien solo mira no sube ni encuadra', async () => {
    stubApi(conFicha())
    abrir('documentos', ['casos.ver'])
    await screen.findByRole('table', { name: 'Documentos del caso' })
    expect(screen.queryByRole('button', { name: /Subir|Encuadrar/ })).toBeNull()
    expect(screen.queryByLabelText('Sumar fotos')).toBeNull()
  })
})
