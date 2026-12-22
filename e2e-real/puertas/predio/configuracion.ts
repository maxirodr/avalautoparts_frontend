import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { Contexto, Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { casoNuevo, como, lista, recibido, ubicaciones, zonas } from './datos.ts'

const referencia = z.object({ uuid: z.string() })
const FUNCIONES = ['guarda_autos']

const nombreNuevo = (unico: string) => `Puerta ${unico} ${randomUUID().slice(0, 6)}`

const crearUbicacion = (mundo: Mundo, nombre: string) =>
  como(
    mundo,
    'supervision',
    (c) => c.post('/predio/ubicaciones', { nombre, tipo: 'propia', funciones: FUNCIONES }),
    referencia,
  )

export const crearZona = async (mundo: Mundo, unico: string) => {
  const ubicacion = await crearUbicacion(mundo, nombreNuevo(unico))
  const zona = await como(
    mundo,
    'supervision',
    (c) => c.post(`/predio/ubicaciones/${ubicacion.uuid}/zonas`, { letra: 'A', tope: 10 }),
    referencia,
  )
  return { ubicacion: ubicacion.uuid, zona: zona.uuid }
}

export const crearSector = async (mundo: Mundo, unico: string, tope = 5) => {
  const { ubicacion, zona } = await crearZona(mundo, unico)
  const sector = await como(
    mundo,
    'supervision',
    (c) => c.post(`/predio/zonas/${zona}/sectores`, { numero: 1, tope }),
    referencia,
  )
  return { ubicacion, zona, sector: sector.uuid }
}

const zonaDe = async (mundo: Mundo, ubicacion: string, zona: string) =>
  (await zonas(mundo, ubicacion)).find(({ uuid }) => uuid === zona)

const topeDelSector = async (mundo: Mundo, ubicacion: string, sector: string) => {
  const todas = await como(
    mundo,
    'supervision',
    (c) => c.get(`/predio/ubicaciones/${ubicacion}/zonas`),
    z.array(z.object({ sectores: z.array(referencia.extend({ tope: z.number().nullable() })) })),
  )
  return todas.flatMap(({ sectores }) => sectores).find(({ uuid }) => uuid === sector)?.tope
}

const editarSector = (tope: number, ocupado: boolean) => async (contexto: Contexto) => {
  const { yo, mundo, unico } = contexto
  const { ubicacion, sector } = await crearSector(mundo, unico, 2)
  if (ocupado) await recibido(mundo, await casoNuevo(mundo, unico), sector)
  return {
    hacer: async () => [await yo.put(`/predio/sectores/${sector}`, { numero: 1, tope })],
    quedoHecho: async () => (await topeDelSector(mundo, ubicacion, sector)) === tope,
  }
}

export const configuracion: Escenarios = {
  'ubicaciones-ver': async ({ yo, mundo, unico }) => {
    const nombre = nombreNuevo(unico)
    await crearUbicacion(mundo, nombre)
    const ubicacion = z.object({ nombre: z.string() })
    return {
      hacer: async () => [await yo.get('/predio/ubicaciones')],
      trajo: ([respuesta]) => lista(respuesta, ubicacion).some((una) => una.nombre === nombre),
    }
  },
  'ubicacion-crear': ({ yo, mundo, unico }) => {
    const nombre = nombreNuevo(unico)
    const cuerpo = { nombre, tipo: 'propia', funciones: FUNCIONES }
    return Promise.resolve({
      hacer: async () => [await yo.post('/predio/ubicaciones', cuerpo)],
      quedoHecho: async () => (await ubicaciones(mundo)).some((una) => una.nombre === nombre),
    })
  },
  'ubicacion-editar': async ({ yo, mundo, unico }) => {
    const { uuid } = await crearUbicacion(mundo, nombreNuevo(unico))
    const nombre = nombreNuevo(unico)
    const cuerpo = { nombre, tipo: 'propia', funciones: FUNCIONES }
    return {
      hacer: async () => [await yo.put(`/predio/ubicaciones/${uuid}`, cuerpo)],
      quedoHecho: async () =>
        (await ubicaciones(mundo)).some((una) => una.uuid === uuid && una.nombre === nombre),
    }
  },
  'zonas-ver': async ({ yo, mundo, unico }) => {
    const { ubicacion, zona } = await crearZona(mundo, unico)
    return {
      hacer: async () => [await yo.get(`/predio/ubicaciones/${ubicacion}/zonas`)],
      trajo: ([respuesta]) => lista(respuesta, referencia).some(({ uuid }) => uuid === zona),
    }
  },
  'zona-crear': async ({ yo, mundo, unico }) => {
    const { uuid } = await crearUbicacion(mundo, nombreNuevo(unico))
    return {
      hacer: async () => [
        await yo.post(`/predio/ubicaciones/${uuid}/zonas`, { letra: 'B', tope: 8 }),
      ],
      quedoHecho: async () => (await zonas(mundo, uuid)).some(({ letra }) => letra === 'B'),
    }
  },
  'zona-editar': async ({ yo, mundo, unico }) => {
    const { ubicacion, zona } = await crearZona(mundo, unico)
    return {
      hacer: async () => [await yo.put(`/predio/zonas/${zona}`, { letra: 'A', tope: 12 })],
      quedoHecho: async () => (await zonaDe(mundo, ubicacion, zona))?.tope === 12,
    }
  },
  'sector-crear': async ({ yo, mundo, unico }) => {
    const { ubicacion, zona } = await crearZona(mundo, unico)
    return {
      hacer: async () => [await yo.post(`/predio/zonas/${zona}/sectores`, { numero: 7, tope: 5 })],
      quedoHecho: async () =>
        (await zonaDe(mundo, ubicacion, zona))?.sectores.some(({ numero }) => numero === 7) ===
        true,
    }
  },
  'sector-editar': editarSector(6, false),
  'sector-tope-bajo-lo-ocupado': editarSector(0, true),
}
