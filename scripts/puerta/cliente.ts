import type { z } from 'zod'

const RAIZ = '/api/v1'
const LIMITE_MS = 120_000

export interface Respuesta {
  metodo: string
  camino: string
  codigo: number
  texto: string
  tipo: string
}

export interface Archivo {
  nombre: string
  tipo: string
  contenido: Buffer
}

export interface Origen {
  /** Donde escucha el backend. */
  backend: string
  /** Como si la llamada saliera del front: Sanctum abre sesión solo para ese host. */
  front: string
}

/** Cuántas veces se le pidió algo al backend, para saber en qué se va el tiempo de cada celda. */
export const medida = { llamadas: 0 }

/** Un navegador sin pantalla: guarda sus cookies y manda el token contra CSRF. */
export class Cliente {
  readonly #origen: Origen
  readonly #cookies = new Map<string, string>()

  constructor(origen: Origen) {
    this.#origen = origen
  }

  get = (camino: string) => this.pedir('GET', camino)
  post = (camino: string, cuerpo: unknown = {}) => this.pedir('POST', camino, cuerpo)
  put = (camino: string, cuerpo: unknown = {}) => this.pedir('PUT', camino, cuerpo)
  patch = (camino: string, cuerpo: unknown = {}) => this.pedir('PATCH', camino, cuerpo)
  borrar = (camino: string, cuerpo: unknown = {}) => this.pedir('DELETE', camino, cuerpo)
  /** Un archivo, como lo sube el formulario de la pantalla. */
  subir = (camino: string, campo: string, archivo: Blob, nombre: string) => {
    const formulario = new FormData()
    formulario.append(campo, archivo, nombre)
    return this.pedir('POST', camino, formulario)
  }
  /** Archivos con sus datos, como manda el formulario entero de la pantalla. */
  mandarFormulario = (camino: string, formulario: FormData) =>
    this.pedir('POST', camino, formulario)

  /** Un formulario con un archivo, como lo manda la pantalla al subir un papel. */
  subirFormulario = (camino: string, campos: Record<string, string>, archivo: Archivo) => {
    const formulario = new FormData()
    for (const [clave, valor] of Object.entries(campos)) formulario.append(clave, valor)
    const contenido = new Blob([new Uint8Array(archivo.contenido)], { type: archivo.tipo })
    formulario.append('archivo', contenido, archivo.nombre)
    return this.pedir('POST', camino, formulario)
  }

  async pedir(metodo: string, camino: string, cuerpo?: unknown): Promise<Respuesta> {
    // Sin el token, un 419 taparía la respuesta que se quiere ver.
    if (metodo !== 'GET' && !this.#cookies.has('XSRF-TOKEN')) {
      await this.#ir('GET', '/sanctum/csrf-cookie')
    }
    const respuesta = await this.#ir(metodo, `${RAIZ}${camino}`, cuerpo)
    return {
      metodo,
      camino: `${RAIZ}${camino}`,
      codigo: respuesta.status,
      texto: await respuesta.text(),
      tipo: respuesta.headers.get('content-type') ?? '',
    }
  }

  async #ir(metodo: string, camino: string, cuerpo?: unknown): Promise<Response> {
    const respuesta = await fetch(`${this.#origen.backend}${camino}`, {
      method: metodo,
      headers: {
        Accept: 'application/json',
        Origin: this.#origen.front,
        Referer: `${this.#origen.front}/`,
        Cookie: [...this.#cookies].map(([clave, valor]) => `${clave}=${valor}`).join('; '),
        'X-XSRF-TOKEN': decodeURIComponent(this.#cookies.get('XSRF-TOKEN') ?? ''),
        ...(cuerpo === undefined || cuerpo instanceof FormData
          ? {}
          : { 'Content-Type': 'application/json' }),
      },
      body:
        cuerpo === undefined ? null : cuerpo instanceof FormData ? cuerpo : JSON.stringify(cuerpo),
      redirect: 'manual',
      signal: AbortSignal.timeout(LIMITE_MS),
    })
    medida.llamadas += 1
    for (const cookie of respuesta.headers.getSetCookie()) {
      const [par = ''] = cookie.split(';')
      const corte = par.indexOf('=')
      if (corte > 0) this.#cookies.set(par.slice(0, corte), par.slice(corte + 1))
    }
    return respuesta
  }
}

export const salioBien = ({ codigo }: Respuesta): boolean => codigo >= 200 && codigo < 300

/** Los datos de una respuesta que tenía que salir bien; si no, corta diciendo qué pasó. */
export function datos<T>(respuesta: Respuesta, esquema: z.ZodType<T>): T {
  if (!salioBien(respuesta)) {
    const { metodo, camino, codigo, texto } = respuesta
    throw new Error(`${metodo} ${camino} respondió ${codigo}: ${texto.slice(0, 300)}`)
  }
  const cuerpo: unknown = JSON.parse(respuesta.texto)
  const adentro = typeof cuerpo === 'object' && cuerpo !== null && 'data' in cuerpo
  return esquema.parse(adentro ? cuerpo.data : cuerpo)
}
