import { describe, expect, it } from 'vitest'
import { correrCelda } from './celda.ts'
import { Cliente, type Respuesta } from './cliente.ts'
import { huecosDeCobertura } from './cobertura.ts'
import type { Contexto, Escenario, Escenarios } from './escenario.ts'
import { leerEsperado, usuariosDe, type AccionEsperada, type Esperado } from './esperado.ts'
import {
  armarInforme,
  completar,
  esVerde,
  respaldarSinPantalla,
  type DatosDelInforme,
} from './informe.ts'
import { Mundo } from './mundo.ts'
import { rutaDelPedido } from './rutas.ts'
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
const esperado = (acciones = [accion()]): Esperado => ({
  modulo: 'cosas',
  rutas: ['cosas.'],
  acciones,
})
const huecos = (mas: Partial<Parameters<typeof huecosDeCobertura>[0]> = {}) =>
  huecosDeCobertura({
    esperado: esperado(),
    rutas: ['cosas.index', 'otras.index'],
    escenarios: ['ver'],
    ...mas,
  })

describe('cobertura', () => {
  it('no falta nada si cada ruta tiene su fila y cada fila su escenario', () => {
    expect(huecos()).toEqual([])
  })
  it('avisa una ruta del módulo sin fila', () => {
    expect(huecos({ rutas: ['cosas.index', 'cosas.store'] }).join()).toContain('cosas.store')
  })
  it('avisa una fila con una ruta que ya no existe', () => {
    expect(huecos({ rutas: ['cosas.otra'] }).join()).toContain('ya no existe')
  })
  it('avisa una fila sin escenario y un escenario sin fila', () => {
    expect(huecos({ escenarios: [] })).toEqual(['«ver» no tiene escenario.'])
    expect(huecos({ escenarios: ['ver', 'viejo'] }).join()).toContain('viejo')
  })
  it('avisa un usuario que falta en la fila', () => {
    const sinSistema = Object.fromEntries(
      Object.entries(todos('si')).filter(([usuario]) => usuario !== 'sistema'),
    )
    const faltan = huecos({ esperado: esperado([accion({ puede: sinSistema })]) })
    expect(faltan).toEqual(['«ver» no dice qué pasa con sistema.'])
  })
  it('un valor desconocido corta la puerta', () => {
    const raro = { ...esperado(), acciones: [{ ...accion(), puede: { sistema: 'quizás' } }] }
    expect(() => leerEsperado(JSON.stringify(raro))).toThrow()
  })
})

describe('rutas', () => {
  const rutas = [
    { nombre: 'show', metodos: ['GET', 'HEAD'], uri: 'api/v1/usuarios/{persona}' },
    { nombre: 'resumen', metodos: ['GET', 'HEAD'], uri: 'api/v1/usuarios/resumen' },
  ]
  it('elige la más literal y mira el método', () => {
    expect(rutaDelPedido(rutas, 'GET', '/api/v1/usuarios/resumen?x=1')).toBe('resumen')
    expect(rutaDelPedido(rutas, 'GET', '/api/v1/usuarios/123')).toBe('show')
    expect(rutaDelPedido(rutas, 'PUT', '/api/v1/usuarios/123')).toBeNull()
  })
})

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
const hechas = (estado: Celda['estado'] = 'hizo'): Celda[] =>
  USUARIOS.map((usuario) => ({ accion: 'ver', usuario, esperado: 'si', estado, detalle: null }))

describe('informe', () => {
  it('es verde solo con todas las celdas bien', () => {
    expect(esVerde(datos(hechas()))).toBe(true)
    for (const mal of ['falla', 'sin probar', 'sin definir'] as const) {
      expect(esVerde(datos([...hechas().slice(1), ...hechas(mal).slice(0, 1)]))).toBe(false)
    }
  })
  it('un usuario con cero celdas no es verde', () => {
    expect(esVerde(datos(hechas().slice(1)))).toBe(false)
  })
  it('un hueco, una comprobación o una historia mal tampoco', () => {
    const mal = { que: 'x', estado: 'sin probar', detalle: null } as const
    expect(esVerde({ ...datos(hechas()), huecos: ['x'] })).toBe(false)
    expect(esVerde({ ...datos(hechas()), comprobaciones: [mal] })).toBe(false)
    expect(esVerde({ ...datos(hechas()), historias: [mal] })).toBe(false)
  })
  it('«sin pantalla» vale solo si la llamada del mismo usuario pasó, y se cuenta aparte', () => {
    const [primera, ...resto] = hechas()
    if (primera === undefined) throw new Error('sin celdas')
    const sinPantalla = {
      ...primera,
      estado: 'sin pantalla',
      detalle: 'el alta no es suya',
    } as const
    const conPantallas = { ...datos(hechas()), pantallas: [sinPantalla, ...resto] }
    expect(esVerde(conPantallas)).toBe(true)
    expect(armarInforme(conPantallas)).toContain('sin pantalla: 1')

    const llamadaMal = { ...datos([{ ...primera, estado: 'falla', detalle: null }, ...resto]) }
    expect(respaldarSinPantalla([sinPantalla], llamadaMal.acciones)[0]?.estado).toBe('falla')
    expect(esVerde({ ...llamadaMal, pantallas: [sinPantalla, ...resto] })).toBe(false)
    expect(esVerde(datos([sinPantalla, ...resto]))).toBe(false)
  })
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
  it('lo que nadie corrió aparece como sin probar', () => {
    const celdas = completar(hechas().slice(1), [accion()], [...USUARIOS])
    expect(celdas).toHaveLength(12)
    expect(celdas.filter(({ estado }) => estado === 'sin probar')).toHaveLength(1)
  })
  it('cuenta la falla con su fuente y lo que pasó', () => {
    const [primera, ...resto] = hechas()
    if (primera === undefined) throw new Error('sin celdas')
    const texto = armarInforme(
      datos([{ ...primera, estado: 'falla', detalle: 'respondió 500' }, ...resto]),
    )
    expect(texto).toContain('NO PASÓ')
    expect(texto).toContain('SDR §1')
    expect(texto).toContain('respondió 500')
  })
})

describe('correr una celda', () => {
  const rutas = [{ nombre: 'cosas.index', metodos: ['GET'], uri: 'api/v1/cosas' }]
  const respuesta = (codigo: number, camino = '/api/v1/cosas'): Respuesta => ({
    metodo: 'GET',
    camino,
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

  it('sin escenario, o si no se pudo preparar, queda sin probar con el motivo', async () => {
    expect(await correr(undefined)).toMatchObject({ estado: 'sin probar' })
    const roto: Escenario = () => Promise.reject(new Error('no hay casos'))
    expect((await correr(roto)).detalle).toContain('no hay casos')
  })
  it('si no llama a la ruta de la fila, no cuenta', async () => {
    const otra = () =>
      Promise.resolve({
        hacer: () => Promise.resolve([respuesta(200, '/api/v1/otra')]),
        trajo: () => true,
      })
    expect((await correr(otra)).detalle).toContain('cosas.index')
  })
  it('un cambio que ya estaba hecho antes no prueba nada', async () => {
    const yaEstaba = () =>
      Promise.resolve({
        hacer: () => Promise.resolve([respuesta(200)]),
        quedoHecho: () => Promise.resolve(true),
      })
    expect(await correr(yaEstaba)).toMatchObject({ estado: 'sin probar' })
  })
  it('si no se pudo dejar como estaba, no queda verde', async () => {
    const sucio = () =>
      Promise.resolve({
        hacer: () => Promise.resolve([respuesta(200)]),
        trajo: () => true,
        limpiar: () => Promise.reject(new Error('quedó cambiado')),
      })
    expect(await correr(sucio)).toMatchObject({ estado: 'falla' })
  })
  it('marca falla cuando lo esperado y lo que pasa no coinciden', async () => {
    const lista = () =>
      Promise.resolve({ hacer: () => Promise.resolve([respuesta(200)]), trajo: () => true })
    expect(await correr(lista)).toMatchObject({ estado: 'hizo' })
    expect(await correr(lista, accion({ puede: todos('no') }))).toMatchObject({ estado: 'falla' })
  })
})
