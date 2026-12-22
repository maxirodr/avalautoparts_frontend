import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { z } from 'zod'
import type { RunnerConfig } from '../e2e-real/config.ts'
import { catalogoDeInicio, filasDeLaBase, type ConfigDeBase } from './base.ts'
import { Cliente, datos, salioBien, type Respuesta } from './cliente.ts'
import { SUCURSAL } from './usuarios.ts'

const sucursales = z.array(z.object({ uuid: z.string(), nombre: z.string() }))

type ConfigDelMundo = Pick<
  RunnerConfig,
  'password' | 'backendPort' | 'frontOrigin' | 'storageDir' | 'backendDir'
> &
  ConfigDeBase

/** Lo que los escenarios necesitan alrededor del usuario en prueba: otras sesiones, el correo. */
export class Mundo {
  readonly #config: ConfigDelMundo
  readonly #sesiones = new Map<string, Cliente>()
  /** Ninguna prueba las cambia: se piden una sola vez. */
  #sucursales: z.infer<typeof sucursales> | null = null

  constructor(config: ConfigDelMundo) {
    this.#config = config
  }

  get password(): string {
    return this.#config.password
  }

  /** Lo que hay en la base, leído por afuera del sistema. */
  enLaBase = (sql: string, valores: string[]): string => filasDeLaBase(this.#config, sql, valores)

  #catalogo: string | null = null

  /** El catálogo del inicio que declara el backend, leído una vez. */
  catalogoDeInicio(): string {
    this.#catalogo ??= catalogoDeInicio(this.#config)
    return this.#catalogo
  }

  /** Alguien que todavía no entró. */
  anonimo(): Cliente {
    return new Cliente({
      backend: `http://127.0.0.1:${this.#config.backendPort}`,
      front: this.#config.frontOrigin,
    })
  }

  async sucursal(nombre: string): Promise<string> {
    this.#sucursales ??= datos(await this.anonimo().get('/identidad/sucursales'), sucursales)
    const una = this.#sucursales.find((sucursal) => sucursal.nombre === nombre)
    if (una === undefined) throw new Error(`No existe la sucursal ${nombre}.`)
    return una.uuid
  }

  /** Entra parado en su sucursal. No comprueba el resultado: eso es de quien llama. */
  async entrar(
    cliente: Cliente,
    usuario: string,
    password: string = this.password,
  ): Promise<Respuesta> {
    const sucursal = await this.sucursal(SUCURSAL[usuario] ?? 'Centro')
    return cliente.post('/identidad/login', { usuario, password, sucursal })
  }

  async sesionNueva(usuario: string, password: string = this.password): Promise<Cliente> {
    const cliente = this.anonimo()
    const respuesta = await this.entrar(cliente, usuario, password)
    if (!salioBien(respuesta)) {
      throw new Error(`${usuario} no pudo entrar: ${respuesta.codigo} ${respuesta.texto}`)
    }
    return cliente
  }

  /** La sesión compartida de un usuario: una por corrida, para no entrar en cada celda. */
  async como(usuario: string): Promise<Cliente> {
    const abierta = this.#sesiones.get(usuario)
    if (abierta !== undefined) return abierta
    const nueva = await this.sesionNueva(usuario)
    this.#sesiones.set(usuario, nueva)
    return nueva
  }

  /** Después de algo que cierra las sesiones de ese usuario: la próxima vez entra de nuevo. */
  olvidar(usuario: string): void {
    this.#sesiones.delete(usuario)
  }

  /** Todo lo que salió por correo en esta corrida (el runner lo escribe en su log). */
  /** Sin log todavía no salió ningún correo: la base viene de la semilla, no de sembrar acá. */
  correo(): string {
    const log = resolve(this.#config.storageDir, 'logs', 'laravel.log')
    return existsSync(log) ? readFileSync(log, 'utf8') : ''
  }
}
