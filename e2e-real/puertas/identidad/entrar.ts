import { z } from 'zod'
import { datos, salioBien, type Respuesta } from '../../../scripts/puerta/cliente.ts'
import type { Contexto, Escenarios } from '../../../scripts/puerta/escenario.ts'
import type { Mundo } from '../../../scripts/puerta/mundo.ts'
import { FUERA_DE_HORARIO } from '../../../scripts/puerta/usuarios.ts'
import {
  conRespaldo,
  conSucursales,
  correoDe,
  ficha,
  otraSesion,
  franjaCerrada,
  rolConUuid,
  uuidDe,
  ADMINISTRADOR,
} from './datos.ts'
import { pedirToken, ponerContrasena, ultimoToken } from '../../../scripts/puerta/personas.ts'

const YO = '/identidad/me'
const LOGIN = '/identidad/login'
const MALA = 'no-es-esta-clave'

/** Le vale la contraseña. Quien está fuera de horario no entra igual, pero el sistema lo distingue. */
async function leSirve(mundo: Mundo, usuario: string, password: string): Promise<boolean> {
  const respuesta = await mundo.entrar(mundo.anonimo(), usuario, password)
  return salioBien(respuesta) || respuesta.texto.includes('fuera_de_horario')
}

const claveNueva = (unico: string) => `Clave-nueva-${unico}`
const recuperar = (email: string, token: string, password: string) => ({
  email,
  token,
  password,
  password_confirmation: password,
})
const volverALaDeSiempre = async ({ mundo, usuario }: Contexto) => {
  await ponerContrasena(mundo, correoDe(usuario))
  mundo.olvidar(usuario)
}

/** La deja como estaba por el mismo camino, Mi cuenta: el enlace queda para las filas que lo prueban. */
async function volverDesdeMiCuenta(contexto: Contexto, nueva: string): Promise<void> {
  const { mundo, usuario } = contexto
  const cliente = mundo.anonimo()
  if (!salioBien(await mundo.entrar(cliente, usuario, nueva))) {
    // No la cambió, o no puede entrar a Mi cuenta (fuera de horario): la de siempre por el enlace.
    if (!(await leSirve(mundo, usuario, mundo.password))) await volverALaDeSiempre(contexto)
    return
  }
  const cuerpo = { actual: nueva, password: mundo.password, password_confirmation: mundo.password }
  datos(await cliente.put('/identidad/mi-cuenta/contrasena', cuerpo), z.unknown())
  mundo.olvidar(usuario)
}

/** Con la contraseña mal, la respuesta es la misma para todos y para alguien que no existe. */
const noDelataQuienExiste = (mundo: Mundo) => async (respuestas: Respuesta[]) => {
  const inventado = await mundo.entrar(mundo.anonimo(), 'nadie-con-este-nombre', MALA)
  const igual = respuestas.every(
    ({ codigo, texto }) => codigo === inventado.codigo && texto === inventado.texto,
  )
  return igual
    ? null
    : `no responde igual que con un usuario que no existe (${inventado.codigo} ${inventado.texto})`
}

export const entrar: Escenarios = {
  login: ({ mundo, usuario }) => {
    const cliente = mundo.anonimo()
    return Promise.resolve({
      hacer: async () => [await mundo.entrar(cliente, usuario)],
      quedoHecho: async () => salioBien(await cliente.get(YO)),
    })
  },
  'login-contrasena-mal': ({ mundo, usuario }) => {
    const cliente = mundo.anonimo()
    return Promise.resolve({
      hacer: async () => [await mundo.entrar(cliente, usuario, MALA)],
      quedoHecho: async () => salioBien(await cliente.get(YO)),
      ademas: noDelataQuienExiste(mundo),
    })
  },
  'login-sucursal-no-asignada': async (contexto) => {
    const { mundo, usuario } = contexto
    const cliente = mundo.anonimo()
    const limpiar = await conSucursales(contexto, ['Centro'])
    const sucursal = await mundo.sucursal('Ruta')
    const credenciales = { usuario, password: mundo.password, sucursal }
    const conOtraClave = { ...credenciales, password: MALA }
    return {
      hacer: async () => [await cliente.post(LOGIN, credenciales)],
      quedoHecho: async () => salioBien(await cliente.get(YO)),
      // Con la contraseña mal, tampoco delata que la sucursal no es suya.
      ademas: async () =>
        noDelataQuienExiste(mundo)([await mundo.anonimo().post(LOGIN, conOtraClave)]),
      limpiar,
    }
  },
  'sesion-pasada-la-franja': async (contexto) => {
    const { mundo, usuario, unico } = contexto
    const cliente = await otraSesion(contexto)
    const lectura = {
      hacer: async () => [await cliente.get(YO)],
      trajo: () => true,
      cortaLaSesion: true,
    }
    // Su rol no lo deja entrar nunca: no hay sesión que cortar.
    if (usuario === FUERA_DE_HORARIO) return lectura
    const { roles } = await ficha(mundo, await uuidDe(mundo, usuario))
    // Con el horario del Administrador cerrado, lo tiene que reabrir otro.
    const esElAdministrador = roles.some(({ nombre }) => nombre === ADMINISTRADOR)
    const respaldo = esElAdministrador ? await conRespaldo(mundo, unico) : null
    const quien = respaldo?.cliente ?? (await mundo.como('sistema'))
    const antes = await Promise.all(
      roles.map(async ({ uuid }) => ({ uuid, franjas: (await rolConUuid(mundo, uuid))?.franjas })),
    )
    const poner = async (uuid: string, franjas: unknown) =>
      datos(
        await quien.put(`/identidad/roles/${uuid}/franja`, { franjas, confirmado: true }),
        z.unknown(),
      )
    for (const { uuid } of roles) await poner(uuid, franjaCerrada())
    return {
      ...lectura,
      limpiar: async () => {
        for (const { uuid, franjas } of antes) await poner(uuid, franjas ?? null)
        mundo.olvidar(usuario)
        await respaldo?.soltar()
      },
    }
  },
  logout: async (contexto) => {
    const cliente = await otraSesion(contexto)
    return {
      hacer: async () => [await cliente.post('/identidad/logout')],
      quedoHecho: async () => contexto.conSesion && (await cliente.get(YO)).codigo === 401,
    }
  },
  'contrasena-olvido': ({ mundo, usuario }) => {
    const email = correoDe(usuario)
    const antes = ultimoToken(mundo, email)
    return Promise.resolve({
      hacer: async () => [await mundo.anonimo().post('/identidad/contrasena/olvido', { email })],
      quedoHecho: () => Promise.resolve(ultimoToken(mundo, email) !== antes),
    })
  },
  'contrasena-restablecer': async (contexto) => {
    const { mundo, usuario, unico } = contexto
    const nueva = claveNueva(unico)
    const email = correoDe(usuario)
    const cuerpo = recuperar(email, await pedirToken(mundo, email), nueva)
    return {
      hacer: async () => [await mundo.anonimo().post('/identidad/contrasena/restablecer', cuerpo)],
      quedoHecho: () => leSirve(mundo, usuario, nueva),
      limpiar: () => volverALaDeSiempre(contexto),
    }
  },
  'contrasena-restablecer-enlace-usado': async ({ mundo, usuario, unico }) => {
    const nueva = claveNueva(unico)
    const email = correoDe(usuario)
    const token = await pedirToken(mundo, email)
    const camino = '/identidad/contrasena/restablecer'
    datos(await mundo.anonimo().post(camino, recuperar(email, token, mundo.password)), z.unknown())
    mundo.olvidar(usuario)
    return {
      hacer: async () => [await mundo.anonimo().post(camino, recuperar(email, token, nueva))],
      quedoHecho: () => leSirve(mundo, usuario, nueva),
    }
  },
  'mi-contrasena': async (contexto) => {
    const { mundo, usuario, unico } = contexto
    const cliente = await otraSesion(contexto)
    const nueva = claveNueva(unico)
    const cuerpo = { actual: mundo.password, password: nueva, password_confirmation: nueva }
    return {
      hacer: async () => [await cliente.put('/identidad/mi-cuenta/contrasena', cuerpo)],
      quedoHecho: () => leSirve(mundo, usuario, nueva),
      limpiar: () => volverDesdeMiCuenta(contexto, nueva),
    }
  },
  'cerrar-otras-sesiones': async (contexto) => {
    const { mundo, usuario, conSesion } = contexto
    const cliente = await otraSesion(contexto)
    const otroEquipo = await otraSesion(contexto)
    const camino = '/identidad/mi-cuenta/cerrar-otras-sesiones'
    return {
      hacer: async () => [await cliente.post(camino, { password: mundo.password })],
      // Se cerró la del otro equipo y la propia sigue.
      quedoHecho: async () =>
        conSesion && (await otroEquipo.get(YO)).codigo === 401 && salioBien(await cliente.get(YO)),
      limpiar: () => {
        mundo.olvidar(usuario)
        return Promise.resolve()
      },
    }
  },
}
