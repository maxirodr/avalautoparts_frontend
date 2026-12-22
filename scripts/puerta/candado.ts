import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline'

const NOMBRE = 'puerta-e2e'
/** Quién lo tiene, para el que espera. El que manda es el candado de MySQL, no este archivo. */
const QUIEN = resolve(tmpdir(), `${NOMBRE}.quien`)

/**
 * Toma el candado y lo tiene mientras la entrada siga abierta: si la puerta termina o se cae, se
 * cierra la conexión y MySQL lo suelta solo. No usa ninguna base.
 */
const TENER_PHP = [
  "$pdo = new PDO('mysql:host='.getenv('DB_HOST').';port='.getenv('DB_PORT'), getenv('DB_USERNAME'), getenv('DB_PASSWORD'), [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);",
  `while ((int) $pdo->query("SELECT GET_LOCK('${NOMBRE}', 30)")->fetchColumn() !== 1) { echo "ocupado\\n"; }`,
  'echo "tomado\\n";',
  'while (fgets(STDIN) !== false) {}',
].join(' ')

let tenedor: ChildProcessWithoutNullStreams | null = null

const quienLoTiene = (): string => {
  try {
    return readFileSync(QUIEN, 'utf8')
  } catch {
    return 'otra corrida (no dejó quién es)'
  }
}

/** Una sola puerta a la vez en toda la máquina: la que llega después espera su turno. */
export async function tomarCandado(quien: string, decir: (texto: string) => void): Promise<void> {
  const hijo = spawn('php', ['-r', TENER_PHP], {
    env: {
      ...process.env,
      DB_HOST: process.env.E2E_DB_HOST ?? '127.0.0.1',
      DB_PORT: process.env.E2E_DB_PORT ?? '3306',
      DB_USERNAME: process.env.E2E_DB_USERNAME ?? 'root',
      DB_PASSWORD: process.env.E2E_DB_PASSWORD ?? '',
    },
    windowsHide: true,
  })
  tenedor = hijo
  let error = ''
  hijo.stderr.on('data', (parte: Buffer) => (error += parte.toString()))
  const lineas = createInterface({ input: hijo.stdout })
  let esperas = 0
  for await (const linea of lineas) {
    if (linea === 'tomado') {
      writeFileSync(QUIEN, quien)
      return
    }
    if (esperas % 10 === 0)
      decir(`Hay otra puerta corriendo, se espera el turno: ${quienLoTiene()}`)
    esperas += 1
  }
  throw new Error(`No se pudo tomar el candado de la puerta: ${error.trim()}`)
}

export function soltarCandado(): void {
  if (tenedor === null) return
  rmSync(QUIEN, { force: true })
  tenedor.stdin.end()
  tenedor = null
}
