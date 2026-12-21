import { readFileSync } from 'node:fs'
import { expect } from '@playwright/test'

/** El correo del runner no sale: Laravel lo escribe en su log (MAIL_MAILER=log). */
function leerLog(): string {
  const archivo = process.env.E2E_REAL_LARAVEL_LOG
  if (archivo === undefined) throw new Error('Falta E2E_REAL_LARAVEL_LOG: lo pasa e2e:real.')
  return readFileSync(archivo, 'utf8')
}

/** El último enlace para elegir contraseña que le llegó a ese correo, tal cual está en el mensaje. */
export async function enlaceDelCorreo(email: string): Promise<string> {
  let enlace: string | undefined
  await expect
    .poll(() => {
      const enlaces = [...leerLog().matchAll(/href="([^"]*recuperar-contrasena\?[^"]*)"/g)].flatMap(
        (encontrado) => encontrado[1]?.replaceAll('&amp;', '&') ?? [],
      )
      enlace = enlaces.findLast((url) => new URL(url).searchParams.get('email') === email)
      return enlace
    })
    .toBeDefined()
  return enlace ?? ''
}
