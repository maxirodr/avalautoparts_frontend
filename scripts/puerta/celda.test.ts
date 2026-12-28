import { describe, expect, it } from 'vitest'
import { correrCelda } from './celda.ts'
import { Cliente, type Respuesta } from './cliente.ts'
import type { Contexto, Escenarios } from './escenario.ts'
import type { AccionEsperada } from './esperado.ts'
import { Mundo } from './mundo.ts'
import { USUARIOS } from './usuarios.ts'

const fila: AccionEsperada = {
  id: 'inicio',
  accion: 'Ver el inicio',
  rutas: ['cosas.index'],
  pantalla: false,
  fuente: 'DH-33',
  puede: Object.fromEntries(USUARIOS.map((u) => [u, 'vacio'])),
}
const rutas = [{ nombre: 'cosas.index', metodos: ['GET'], uri: 'api/v1/cosas' }]
const contexto: Contexto = {
  usuario: 'facturacion',
  yo: new Cliente({ backend: 'http://127.0.0.1:1', front: 'http://x' }),
  conSesion: true,
  mundo: new Mundo({
    password: 'x',
    backendPort: 1,
    frontOrigin: 'http://x',
    storageDir: '',
    backendDir: '',
    database: '',
    db: { host: '', port: '', username: '', password: '' },
  }),
  unico: '1',
}
const responde =
  (texto: string): Escenarios[string] =>
  () =>
    Promise.resolve({
      hacer: () =>
        Promise.resolve([
          {
            metodo: 'GET',
            camino: '/api/v1/cosas',
            codigo: 200,
            texto,
            tipo: 'application/json',
          } satisfies Respuesta,
        ]),
      trajo: () => Promise.resolve(false),
    })
const estado = async (texto: string) =>
  (await correrCelda(fila, contexto, responde(texto), rutas)).estado

/** «vacio»: respondió 200 y no trajo nada, sea una lista o un objeto con todo vacío (DH-33). */
describe('lo que viene vacío', () => {
  it('una lista vacía o nula no trae nada', async () => {
    expect(await estado('{"data":[]}')).toBe('vacio')
    expect(await estado('{"data":null}')).toBe('vacio')
  })
  it('un inicio sin accesos ni números tampoco', async () => {
    expect(await estado('{"data":{"abre":null,"accesos":[],"numeros":[]}}')).toBe('vacio')
  })
  it('con un dato adentro ya no es vacío', async () => {
    expect(await estado('{"data":[{"id":1}]}')).toBe('falla')
    expect(await estado('{"data":{"abre":null,"accesos":[{"clave":"x"}],"numeros":[]}}')).toBe(
      'falla',
    )
    expect(await estado('{"data":{"total":3}}')).toBe('falla')
  })
})
