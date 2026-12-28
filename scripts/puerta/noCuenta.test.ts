import { describe, expect, it } from 'vitest'
import { correrCelda } from './celda.ts'
import { Cliente, type Respuesta } from './cliente.ts'
import type { Contexto, Escenarios } from './escenario.ts'
import { usuariosDe, type AccionEsperada, type Esperado } from './esperado.ts'
import { esVerde, type DatosDelInforme } from './informe.ts'
import { Mundo } from './mundo.ts'
import { USUARIOS } from './usuarios.ts'
import type { Celda } from './veredicto.ts'

const todos = (valor: 'si' | 'no') => Object.fromEntries(USUARIOS.map((u) => [u, valor]))
const accion = (mas: Partial<AccionEsperada> = {}): AccionEsperada => ({
  id: 'ver',
  accion: 'Ver la lista',
  rutas: ['cosas.index'],
  pantalla: false,
  fuente: 'SDR §1',
  puede: todos('si'),
  ...mas,
})
const esperado = (): Esperado => ({ modulo: 'cosas', rutas: ['cosas.'], acciones: [accion()] })
const datos = (acciones: Celda[]): DatosDelInforme => ({
  fecha: 'hoy',
  commits: { front: 'a', backend: 'b' },
  esperado: esperado(),
  usuarios: usuariosDe(esperado()),
  huecos: [],
  acciones,
  pantallas: [],
  comprobaciones: [],
  historias: [],
})
const hechas = (): Celda[] =>
  USUARIOS.map((usuario) => ({
    accion: 'ver',
    usuario,
    esperado: 'si',
    estado: 'hizo',
    detalle: null,
  }))

const rutas = [{ nombre: 'cosas.index', metodos: ['GET'], uri: 'api/v1/cosas' }]
const respuesta = (codigo: number): Respuesta => ({
  metodo: 'GET',
  camino: '/api/v1/cosas',
  codigo,
  texto: '{"data":[]}',
  tipo: 'application/json',
})
const contexto: Contexto = {
  usuario: 'sistema',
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
const correr = (escenario: Escenarios[string] | undefined, fila = accion()) =>
  correrCelda(fila, contexto, escenario, rutas)

/** DH-31 y DH-32: lo que esta entrega no tiene se muestra con su cita y no suma ni resta. */
describe('filas que no cuentan', () => {
  it('lo que esta entrega no tiene no cuenta, ni en llamadas ni en pantallas', () => {
    const [primera, ...resto] = hechas()
    if (primera === undefined) throw new Error('sin celdas')
    for (const estado of [
      'de otra entrega',
      'fuera de esta entrega',
      'sin acción opcional en esta entrega',
    ] as const) {
      const aparte = { ...primera, estado, detalle: 'la cita' }
      expect(esVerde(datos([aparte, ...resto]))).toBe(true)
      expect(esVerde({ ...datos(hechas()), pantallas: [aparte, ...resto] })).toBe(true)
    }
  })
  it('lo que esta entrega no tiene queda aparte con su cita, y el rechazo se prueba igual', async () => {
    const fuera = { noCuenta: 'fuera de esta entrega', porque: 'DH-31' } as const
    expect(await correr(fuera)).toMatchObject({ estado: 'fuera de esta entrega', detalle: 'DH-31' })
    const sinOpcional = () =>
      Promise.resolve({
        hacer: () => Promise.resolve([respuesta(403)]),
        quedoHecho: () => Promise.resolve(false),
        siNoCuenta: { noCuenta: 'sin acción opcional en esta entrega', porque: 'DH-32' } as const,
      })
    expect(await correr(sinOpcional)).toMatchObject({
      estado: 'sin acción opcional en esta entrega',
    })
    const paraNadie = accion({ puede: todos('no') })
    expect(await correr(sinOpcional, paraNadie)).toMatchObject({ estado: 'rechazado' })
  })
})
