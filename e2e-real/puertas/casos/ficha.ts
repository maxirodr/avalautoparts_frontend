import { z } from 'zod'
import { datos } from '../../../scripts/puerta/cliente.ts'
import type { Escenario, Escenarios } from '../../../scripts/puerta/escenario.ts'
import {
  administracion,
  casoNuevo,
  conPapel,
  dominioDe,
  fichaNueva,
  leerCaso,
  porIdentificar,
  trae,
} from './datos.ts'

const bandeja = z.array(z.object({ uuid: z.string() }))
const fotos = z.object({
  fotos: z.array(z.object({ uuid: z.string(), url: z.string() })).default([]),
})
const tipos = z.object({ tipos_documento: z.array(z.object({ codigo: z.string() })) })
const documentos = z.object({ documentos: z.array(z.unknown()).default([]) })

/** Mira algo que siempre trae datos: alcanza con que traiga ese texto. */
const mirar =
  (camino: string, texto: string): Escenario =>
  ({ yo }) =>
    Promise.resolve({ hacer: async () => [await yo.get(camino)], trajo: trae(texto) })

const enLaBandeja = async (mundo: Parameters<Escenario>[0]['mundo'], dominio: string) =>
  datos(await (await administracion(mundo)).get(`/casos?buscar=${dominio}`), bandeja)

/** Un PNG de 4×2: alcanza para que el servidor lo tome como foto. */
const FOTO =
  'iVBORw0KGgoAAAANSUhEUgAAAAQAAAACCAIAAAASFvFNAAAAEklEQVR4nGP4z8DAwMDAxAAAHAQDAQhMXXEAAAAASUVORK5CYII='

const alta =
  (tipo: string): Escenario =>
  async ({ yo, mundo, unico }) => {
    const nueva = await fichaNueva(mundo, unico, tipo)
    return {
      hacer: async () => [await yo.post('/casos', nueva)],
      quedoHecho: async () => (await enLaBandeja(mundo, nueva.vehiculo.dominio)).length === 1,
    }
  }

export const ficha: Escenarios = {
  store: alta('baja_04d'),
  'store-08': alta('formulario_08'),
  index: async ({ yo, mundo, unico }) => {
    await casoNuevo(mundo, unico)
    const dominio = dominioDe(unico)
    return { hacer: async () => [await yo.get(`/casos?buscar=${dominio}`)], trajo: trae(dominio) }
  },
  resumen: mirar('/casos/resumen', 'data'),
  opciones: mirar('/casos/opciones', 'tipos_caso'),
  modelos: mirar('/casos/marcas/1/modelos', 'Modelo Uno'),
  'rp-propuesto': mirar('/casos/rp-propuesto', '"rp"'),
  show: async ({ yo, mundo, unico }) => {
    const uuid = await casoNuevo(mundo, unico)
    return { hacer: async () => [await yo.get(`/casos/${uuid}`)], trajo: trae(dominioDe(unico)) }
  },
  update: async ({ yo, mundo, unico }) => {
    const uuid = await casoNuevo(mundo, unico)
    const corregida = { ...(await fichaNueva(mundo, unico)), comentario: `Corregido ${unico}` }
    return {
      hacer: async () => [await yo.put(`/casos/${uuid}`, corregida)],
      quedoHecho: async () => (await leerCaso(mundo, uuid)).comentario === corregida.comentario,
    }
  },
  completar: async ({ yo, mundo, unico }) => {
    const uuid = await porIdentificar(mundo, unico)
    const completa = await fichaNueva(mundo, unico)
    return {
      hacer: async () => [await yo.post(`/casos/${uuid}/completar`, completa)],
      quedoHecho: async () => (await leerCaso(mundo, uuid)).rp !== null,
    }
  },
  'documentos-store': async ({ yo, mundo, unico }) => {
    const uuid = await casoNuevo(mundo, unico)
    const admin = await administracion(mundo)
    const [tipo] = datos(await admin.get('/casos/opciones'), tipos).tipos_documento
    if (tipo === undefined) throw new Error('No hay tipos de documento.')
    const leer = async () =>
      datos(await (await administracion(mundo)).get(`/casos/${uuid}`), documentos).documentos
    return {
      hacer: async () => [
        await yo.subir(`/casos/${uuid}/documentos`, conPapel({ tipo: tipo.codigo }, 'archivo')),
      ],
      quedoHecho: async () => (await leer()).length > 0,
    }
  },
  'fotos-store': async ({ yo, mundo, unico }) => {
    const uuid = await casoNuevo(mundo, unico)
    return {
      hacer: async () => [await yo.subir(`/casos/${uuid}/fotos`, conFoto())],
      quedoHecho: async () => (await fotosDe(mundo, uuid)).length > 0,
    }
  },
  'fotos-encuadre': async ({ yo, mundo, unico }) => {
    const uuid = await casoNuevo(mundo, unico)
    const admin = await administracion(mundo)
    datos(await admin.subir(`/casos/${uuid}/fotos`, conFoto()), z.unknown())
    const [foto] = await fotosDe(mundo, uuid)
    if (foto === undefined) throw new Error('La foto no quedó.')
    const recorte = { recorte: { x: 0, y: 0, ancho: 3, alto: 2 } }
    // Encuadrar guarda otra versión de la foto: la dirección cambia.
    return {
      hacer: async () => [await yo.put(`/casos/${uuid}/fotos/${foto.uuid}/encuadre`, recorte)],
      quedoHecho: async () => (await fotosDe(mundo, uuid))[0]?.url !== foto.url,
    }
  },
}

function conFoto(): FormData {
  const formulario = new FormData()
  const png = Buffer.from(FOTO, 'base64')
  formulario.append('foto', new Blob([png], { type: 'image/png' }), 'foto.png')
  return formulario
}

async function fotosDe(mundo: Parameters<Escenario>[0]['mundo'], uuid: string) {
  return datos(await (await administracion(mundo)).get(`/casos/${uuid}`), fotos).fotos
}
