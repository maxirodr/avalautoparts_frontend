import type { Contexto } from '../../../../scripts/puerta/escenario.ts'
import type { Pantallas } from '../../../../scripts/puerta/pantalla.ts'
import { porIdentificar, trasladoPedido } from '../datos.ts'
import { conFoto } from '../foto.ts'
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
// Solo lectura puede leer las listas del alta, pero el alta no es suya: ninguna pantalla suya las usa.
const ALTA = {
  camino: ({ usuario }: Contexto) =>
    usuario === 'solo-lectura'
      ? Promise.reject(new Error('lee la lista, pero la usa solo el alta, que no es suya'))
      : Promise.resolve('casos/nuevo'),
  pantallaEntera: true,
}
const motivo = { motivo: 'Prueba de la puerta' }

export const casos: Pantallas = {
  store: { ...ALTA, control: boton('Dar de alta el caso') },
  'store-08': { ...ALTA, control: (page) => page.getByLabel('Tipo de caso') },
  // Las listas se leen en la bandeja: sus filtros.
  opciones: { ...BANDEJA, control: (page) => page.getByLabel('Tipo de caso') },
  modelos: { ...ALTA, control: (page) => page.getByLabel('Modelo', { exact: true }) },
  'rp-propuesto': {
    ...ALTA,
    control: (page) => page.getByRole('region', { name: 'RP que asigna el sistema' }),
  },
  index: { ...BANDEJA, control: (page) => page.getByRole('table', { name: 'Casos' }) },
  resumen: { ...BANDEJA, control: (page) => page.getByRole('table', { name: 'Casos' }) },
  // Un botón de la bandeja, que también abren otros: sin la entrada del menú.
  exportar: { camino: 'casos', control: boton('Exportar a Excel') },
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
      comoAdministracion(contexto, (a) => a.subirFormulario(`/casos/${caso}/fotos`, conFoto())),
  ),
  'traslados-store': enLaFicha(
    boton('Emitir una orden de traslado'),
    ventana('Orden de traslado'),
    'traslados',
  ),
  'tramos-cancelar': enLaFicha(
    boton('Cancelar el tramo'),
    ventana(/^Cancelar /),
    'traslados',
    conTraslado,
  ),
  'tramos-update': enLaFicha(
    boton('Corregir'),
    ventana('Corregir el tramo'),
    'traslados',
    conTraslado,
  ),
  'traslados-tramos-store': enLaFicha(
    boton('Sumar un tramo'),
    ventana('Sumar un tramo'),
    'traslados',
    (c, caso) =>
      trasladoPedido(c.mundo, caso, true).then(async ({ tramo }) => {
        await comoAdministracion(c, (a) => a.post(`/casos/tramos/${tramo}/salida`))
        await comoAdministracion(c, (a) => a.post(`/casos/tramos/${tramo}/llegada`))
      }),
  ),
}
