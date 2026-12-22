import { z } from 'zod'

/** Una ruta registrada en el backend, como la lista `php artisan route:list --json`. */
export interface Ruta {
  nombre: string
  metodos: string[]
  uri: string
}

const listado = z.array(
  z.object({ name: z.string().nullable(), method: z.string(), uri: z.string() }),
)

export function leerRutas(json: string): Ruta[] {
  return listado
    .parse(JSON.parse(json))
    .flatMap(({ name, method, uri }) =>
      name === null ? [] : [{ nombre: name, metodos: method.split('|'), uri }],
    )
}

const variables = (uri: string): number => uri.match(/\{/g)?.length ?? 0

function calza(uri: string, camino: string): boolean {
  const partes = uri.replace(/^\//, '').split('/')
  const pedidas = camino.replace(/^\//, '').split('/')
  return (
    partes.length === pedidas.length &&
    partes.every((parte, i) => parte.startsWith('{') || parte === pedidas[i])
  )
}

/** Qué ruta atiende ese pedido. Con dos posibles, la más literal (`usuarios/resumen` y no `{persona}`). */
export function rutaDelPedido(rutas: Ruta[], metodo: string, camino: string): string | null {
  const limpio = camino.split('?')[0] ?? camino
  const posibles = rutas.filter((r) => r.metodos.includes(metodo) && calza(r.uri, limpio))
  return posibles.sort((a, b) => variables(a.uri) - variables(b.uri))[0]?.nombre ?? null
}
