import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import type { Archivo } from '../../../scripts/puerta/cliente.ts'

const DOMINIO_DEL_MOLDE = 'ZZ999ZZ'
/** El bloque de números de cada molde: se cambia por otro para que dos planillas no repitan obleas. */
const BLOQUE = { baja04d: '0099000', ipv: 'AB000000' } as const
export type Molde = keyof typeof BLOQUE

const backend = () =>
  resolve(process.env.E2E_BACKEND_DIR ?? resolve(process.cwd(), '..', 'avalautoparts_backend'))

const moldes = new Map<Molde, string>()

/** El PDF de las planillas inventadas del backend (tests/Fixtures/Tramites), el mismo que usan sus tests. */
function molde(tipo: Molde): string {
  const hecho = moldes.get(tipo)
  if (hecho !== undefined) return hecho
  const php = `require 'vendor/autoload.php'; echo base64_encode(Tests\\Fixtures\\Tramites\\PlanillasFicticias::${tipo}()['hojas']->pdf());`
  const pdf = Buffer.from(execFileSync('php', ['-r', php], { cwd: backend() }).toString(), 'base64')
  const texto = pdf.toString('latin1')
  moldes.set(tipo, texto)
  return texto
}

/**
 * La planilla del ente para ese dominio, con un bloque de obleas propio. Los reemplazos tienen el mismo
 * largo que el molde, así el PDF sigue siendo válido sin recalcular nada.
 */
export function planillaDelEnte(tipo: Molde, dominio: string, bloque: string): Archivo {
  if (dominio.length !== DOMINIO_DEL_MOLDE.length || bloque.length !== BLOQUE[tipo].length) {
    throw new Error('El dominio y el bloque tienen que tener el largo del molde.')
  }
  const texto = molde(tipo).replaceAll(DOMINIO_DEL_MOLDE, dominio).replaceAll(BLOQUE[tipo], bloque)
  return {
    nombre: 'planilla.pdf',
    tipo: 'application/pdf',
    contenido: Buffer.from(texto, 'latin1'),
  }
}

let usados = Math.floor(Math.random() * 90_000)

/** Un bloque que no se repite en la corrida: 04D son 7 dígitos, IPV dos letras y 6 dígitos. */
export function bloqueNuevo(tipo: Molde): string {
  usados += 1
  return tipo === 'baja04d'
    ? `77${String(usados).padStart(5, '0')}`
    : `AB7${String(usados).padStart(5, '0')}`
}
