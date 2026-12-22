import { z } from 'zod'
import { franjaCerrada, preparar, rolDescartable } from '../../e2e-real/puertas/identidad/datos.ts'
import type { Comprobacion } from './informe.ts'
import type { Mundo } from './mundo.ts'
import { crearPersona, ponerContrasena } from './personas.ts'
import { FUERA_DE_HORARIO } from './usuarios.ts'

const conMotivo = z.object({ errors: z.object({ acceso: z.literal('fuera_de_horario') }) })

function comprobacion(que: string, bien: boolean, detalle: string): Comprobacion {
  return { que, estado: bien ? 'bien' : 'falla', detalle }
}

/**
 * Lo que la grilla no muestra de quien no puede entrar: que el sistema lo frena al entrar y que,
 * si estaba adentro cuando se le terminó el horario, la sesión se le corta. Lo segundo va con otra
 * persona: el rol de este usuario no tiene ningún horario y así tiene que quedar.
 */
export async function comprobarFueraDeHorario(
  mundo: Mundo,
  corrida: string,
): Promise<Comprobacion[]> {
  const intento = await mundo.entrar(mundo.anonimo(), FUERA_DE_HORARIO)
  const cuerpo: unknown = JSON.parse(intento.texto)
  const noEntra = comprobacion(
    `${FUERA_DE_HORARIO}: no puede entrar`,
    intento.codigo === 403 && conMotivo.safeParse(cuerpo).success,
    `entrar respondió ${intento.codigo}`,
  )

  const nombre = `Turno ${corrida}`
  const rol = await rolDescartable(mundo, { nombre })
  const persona = await crearPersona(mundo, { usuario: `turno${corrida}`, roles: [nombre] })
  await ponerContrasena(mundo, persona.email)
  const adentro = await mundo.sesionNueva(persona.usuario)
  const antes = await adentro.get('/identidad/me')
  await preparar(mundo, (s) =>
    s.put(`/identidad/roles/${rol}/franja`, { franjas: franjaCerrada() }),
  )
  const corte = await adentro.get('/identidad/me')
  const despues = await adentro.get('/identidad/me')
  return [
    noEntra,
    comprobacion(
      'Con la sesión abierta, al terminar el horario se le corta',
      antes.codigo === 200 && [401, 403].includes(corte.codigo) && despues.codigo === 401,
      `antes respondió ${antes.codigo}; al cerrar el horario, ${corte.codigo} y después ${despues.codigo}`,
    ),
  ]
}
