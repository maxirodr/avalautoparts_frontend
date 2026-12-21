import { z } from 'zod'
import { datos } from '../../../scripts/puerta/cliente.ts'
import type { Escenarios } from '../../../scripts/puerta/escenario.ts'

const yoMismo = z.object({ usuario: z.string() })
const acceso = z.object({ clave: z.string(), nombre: z.string() })
const inicio = z.object({ accesos: z.array(acceso) })

export const perfil: Escenarios = {
  me: ({ yo, usuario }) =>
    Promise.resolve({
      hacer: async () => [await yo.get('/identidad/me')],
      trajo: ([respuesta]) =>
        respuesta !== undefined && datos(respuesta, yoMismo).usuario === usuario,
    }),
  // Al menos una entrada (sin «abre», se queda en su día): un inicio vacío no es "lo que su rol hace".
  inicio: ({ yo }) =>
    Promise.resolve({
      hacer: async () => [await yo.get('/identidad/inicio')],
      trajo: ([respuesta]) => {
        if (respuesta === undefined) return false
        const { accesos } = datos(respuesta, inicio)
        return accesos.length > 0
      },
    }),
}
