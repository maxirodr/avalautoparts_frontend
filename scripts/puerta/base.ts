import type { RunnerConfig } from '../e2e-real/config.ts'
import { runToEnd } from '../e2e-real/processes.ts'

export type ConfigDeBase = Pick<RunnerConfig, 'database' | 'db'>

/** Sin el cliente `mysql`: PDO desde PHP, en una transacción de solo lectura. */
const LEER_PHP = [
  "$pdo = new PDO('mysql:host='.getenv('DB_HOST').';port='.getenv('DB_PORT').';dbname='.getenv('DB_DATABASE').';charset=utf8mb4', getenv('DB_USERNAME'), getenv('DB_PASSWORD'), [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);",
  "$pdo->exec('START TRANSACTION READ ONLY');",
  "$consulta = $pdo->prepare(getenv('PUERTA_SQL'));",
  "$consulta->execute(json_decode(getenv('PUERTA_VALORES'), true));",
  'echo json_encode($consulta->fetchAll(PDO::FETCH_ASSOC), JSON_THROW_ON_ERROR);',
].join(' ')

/** Las filas tal como están en la base del runner, sin pasar por el sistema: para comparar. */
export function filasDeLaBase(
  { database, db }: ConfigDeBase,
  sql: string,
  valores: string[],
): string {
  return runToEnd('php', ['-r', LEER_PHP], {
    cwd: import.meta.dirname,
    env: {
      ...process.env,
      DB_HOST: db.host,
      DB_PORT: db.port,
      DB_DATABASE: database,
      DB_USERNAME: db.username,
      DB_PASSWORD: db.password,
      PUERTA_SQL: sql,
      PUERTA_VALORES: JSON.stringify(valores),
    },
  })
}
