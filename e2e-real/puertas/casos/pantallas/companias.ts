import { z } from 'zod'
import { datos } from '../../../../scripts/puerta/cliente.ts'
import type { Contexto } from '../../../../scripts/puerta/escenario.ts'
import type { EnPantalla, Pantallas } from '../../../../scripts/puerta/pantalla.ts'
import { administracion, hoy } from '../datos.ts'
import { boton, enLaFicha, ventana } from './comunes.ts'

const COMPANIAS = { camino: 'companias', entrada: 'Compañías', pantallaEntera: true }
const PAGOS = { entrada: 'Pagos', pantallaEntera: true }

async function companiaNueva({ mundo, unico }: Contexto): Promise<string> {
  const admin = await administracion(mundo)
  const alta = { razon_social: `Prueba ${unico}` }
  const { uuid } = datos(await admin.post('/casos/companias', alta), z.object({ uuid: z.string() }))
  await admin.post(`/casos/companias/${uuid}/tramitadores`, {
    nombre: `Tramitador ${unico}`,
    email: `t${unico}@e2e.test`,
  })
  return `companias/${uuid}`
}
const enLaCompania = (control: EnPantalla['control']): EnPantalla => ({
  camino: companiaNueva,
  control,
  abre: ventana(/./),
})

/** Una factura impaga de la celda: el número entra en la búsqueda. */
async function facturaNueva({ mundo, unico }: Contexto): Promise<string> {
  const numero = `P${unico}`.slice(-20)
  const factura = {
    emisor: `Proveedor ${unico}`,
    tipo_comprobante: 'FA',
    numero,
    fecha: hoy(),
    importe_total: 100000,
    sin_detalle: true,
  }
  datos(await (await administracion(mundo)).post('/casos/facturas', factura), z.unknown())
  return `pagos?buscar=${numero}`
}

export const companias: Pantallas = {
  'companias-index': {
    ...COMPANIAS,
    control: (page) => page.getByRole('table', { name: 'Compañías' }),
  },
  // Botones de pantallas que también miran otros: sin la entrada del menú.
  'companias-store': {
    camino: 'companias',
    control: boton('Sumar una compañía'),
    abre: ventana(/./),
  },
  'companias-show': {
    camino: companiaNueva,
    pantallaEntera: true,
    control: (page) => page.getByRole('heading', { level: 1, name: /^Prueba/ }),
  },
  'companias-update': enLaCompania(boton('Cambiar sus datos')),
  'tramitadores-store': enLaCompania(boton('Sumar un tramitador')),
  'tramitadores-update': enLaCompania(boton(/^Cambiar a /)),
  'facturas-index': {
    ...PAGOS,
    camino: facturaNueva,
    control: (page) => page.getByRole('table', { name: 'Facturas de los proveedores' }),
  },
  'facturas-store': {
    camino: 'pagos',
    control: boton('Cargar una factura'),
    abre: ventana(/./),
  },
  'facturas-update': {
    camino: facturaNueva,
    control: boton(/^Corregir /),
    abre: ventana(/./),
  },
  'ordenes-pago-store': {
    camino: facturaNueva,
    antes: (page) => page.getByRole('checkbox', { name: /^Pagar / }),
    control: boton(/^Armar la orden de pago/),
    abre: ventana('Orden de pago'),
  },
  'ordenes-pago-index': {
    ...PAGOS,
    camino: 'pagos/ordenes',
    control: (page) => page.getByRole('heading', { name: 'Pagos', level: 1 }),
  },
  'costo-update': enLaFicha(boton('Cargar el costo'), ventana(/./), 'pagos'),
  'gastos-store': enLaFicha(boton('Registrar un gasto'), ventana('Registrar un gasto'), 'pagos'),
  'gastos-destroy': enLaFicha(
    boton(/^Quitar /),
    ventana(/./),
    'pagos',
    async ({ mundo, unico }, caso) => {
      const gasto = { tipo: 'reparacion', concepto: `Gasto ${unico}`, importe: 5000, fecha: hoy() }
      datos(await (await administracion(mundo)).post(`/casos/${caso}/gastos`, gasto), z.unknown())
    },
  ),
}
