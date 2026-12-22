import type { Pantallas } from '../../../../scripts/puerta/pantalla.ts'
import { conPapel, porIdentificar } from '../datos.ts'
import {
  boton,
  comoAdministracion,
  conTraslado,
  enLaFicha,
  enlace,
  fichaDe,
  titulo,
  ventana,
} from './comunes.ts'

const BANDEJA = { camino: 'casos', entrada: 'Casos', pantallaEntera: true }
const ALTA = { camino: 'casos/nuevo', pantallaEntera: true }
const motivo = { motivo: 'Prueba de la puerta' }

export const casos: Pantallas = {
  store: { ...ALTA, control: boton('Dar de alta el caso') },
  'store-08': { ...ALTA, control: (page) => page.getByLabel('Tipo de caso') },
  opciones: { ...ALTA, control: (page) => page.getByLabel('Tipo de caso') },
  modelos: { ...ALTA, control: (page) => page.getByLabel('Modelo', { exact: true }) },
  'rp-propuesto': {
    ...ALTA,
    control: (page) => page.getByRole('region', { name: 'RP que asigna el sistema' }),
  },
  index: { ...BANDEJA, control: (page) => page.getByRole('table', { name: 'Casos' }) },
  resumen: { ...BANDEJA, control: (page) => page.getByRole('table', { name: 'Casos' }) },
  exportar: { ...BANDEJA, control: boton('Exportar a Excel') },
  show: { camino: fichaDe(), pantallaEntera: true, control: titulo(/^RP \d+$/) },
  avisos: {
    camino: fichaDe('avisos'),
    pantallaEntera: true,
    control: enlace('Avisos al tramitador'),
  },
  update: enLaFicha(enlace('Corregir los datos'), titulo(/^Corregir/)),
  completar: {
    camino: async (contexto) => `casos/${await porIdentificar(contexto.mundo, contexto.unico)}`,
    control: enlace('Completar el caso'),
  },
  'movimientos-store': enLaFicha(
    boton('Registrar un movimiento'),
    ventana('Registrar un movimiento'),
  ),
  'anulacion-store': enLaFicha(boton('Pedir la anulación'), ventana(/anulación/)),
  'complicado-store': enLaFicha(
    boton('Marcar como caso complicado'),
    ventana('Marcar como caso complicado'),
  ),
  'complicado-destroy': enLaFicha(boton('Levantar la marca'), ventana(/^Levantar/), '', (c, caso) =>
    c.mundo.como('supervision').then((s) => s.post(`/casos/${caso}/complicado`, motivo)),
  ),
  'documentos-store': enLaFicha(
    boton('Subir un documento'),
    ventana('Subir un documento'),
    'documentos',
  ),
  'fotos-store': enLaFicha((page) => page.getByText('Sumar fotos'), undefined, 'documentos'),
  'fotos-encuadre': enLaFicha(
    boton('Encuadrar la foto 1'),
    ventana('Encuadrar la foto'),
    'documentos',
    (contexto, caso) =>
      comoAdministracion(contexto, (a) => a.subir(`/casos/${caso}/fotos`, foto())),
  ),
  'traslados-store': enLaFicha(
    boton('Emitir una orden de traslado'),
    ventana('Orden de traslado'),
    'traslados',
  ),
  'traslados-show': {
    camino: fichaDe('traslados', conTraslado),
    pantallaEntera: true,
    control: (page) => page.getByRole('heading', { name: /^Orden de traslado \d+$/ }),
  },
  'tramos-salida': enLaFicha(
    boton('Registrar la salida'),
    ventana(/salida/),
    'traslados',
    conTraslado,
  ),
  'tramos-cancelar': enLaFicha(
    boton('Cancelar el tramo'),
    ventana(/[Cc]ancelar/),
    'traslados',
    conTraslado,
  ),
  'tramos-update': enLaFicha(boton('Corregir'), ventana(/./), 'traslados', conTraslado),
  'tramos-llegada': enLaFicha(
    boton('Registrar la llegada'),
    ventana(/llegada/),
    'traslados',
    (c, caso) =>
      conTraslado(c, caso).then(({ tramo }) =>
        comoAdministracion(c, (a) => a.post(`/casos/tramos/${tramo}/salida`)),
      ),
  ),
  'traslados-tramos-store': enLaFicha(
    boton('Sumar un tramo'),
    ventana(/./),
    'traslados',
    (c, caso) =>
      conTraslado(c, caso).then(async ({ tramo }) => {
        await comoAdministracion(c, (a) => a.post(`/casos/tramos/${tramo}/salida`))
        await comoAdministracion(c, (a) => a.post(`/casos/tramos/${tramo}/llegada`))
      }),
  ),
}

/** El mismo PNG chico de los escenarios. */
function foto(): FormData {
  const formulario = conPapel({}, 'nada')
  formulario.delete('nada')
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAQAAAACCAIAAAASFvFNAAAAEklEQVR4nGP4z8DAwMDAxAAAHAQDAQhMXXEAAAAASUVORK5CYII=',
    'base64',
  )
  formulario.append('foto', new Blob([png], { type: 'image/png' }), 'foto.png')
  return formulario
}
