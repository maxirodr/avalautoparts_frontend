import { z } from 'zod'
import type { Respuesta } from './cliente.ts'
import type { Contexto, Escenarios, Prueba } from './escenario.ts'
import { permisoDe, type AccionEsperada, type Permiso } from './esperado.ts'
import { compararConInexistente } from './oculto.ts'
import { rutaDelPedido, type Ruta } from './rutas.ts'
import { juzgar, type Celda, type Llamada, type Veredicto } from './veredicto.ts'

const mensaje = (error: unknown): string => (error instanceof Error ? error.message : String(error))
const sinProbar = (detalle: string): Veredicto => ({ estado: 'sin probar', detalle })

/** Lo que respondió, para que la falla se entienda sin volver a correrla. */
const resumen = (respuestas: Respuesta[]): string =>
  respuestas
    .map((r) => `${r.metodo} ${r.camino} → ${r.codigo} ${r.texto.slice(0, 160)}`)
    .join(' · ')

const conRegla = z.object({ errors: z.object({ regla: z.string() }) })
const nada = z.union([z.null(), z.array(z.unknown()).length(0)])
/** Nada: null, una lista vacía o un objeto en el que todo es eso (el inicio sin accesos ni números). */
const conDatos = z.object({ data: z.union([nada, z.record(z.string(), nada)]) })

function llamada({ codigo, tipo, texto }: Respuesta): Llamada {
  const cuerpo: unknown = tipo.includes('json') && texto !== '' ? JSON.parse(texto) : null
  const vacio = conDatos.safeParse(cuerpo)
  return {
    codigo,
    regla: conRegla.safeParse(cuerpo).data?.errors.regla ?? null,
    sinDatos: vacio.success,
  }
}

/** El cambio quedó hecho, la lectura trajo los datos o lo de otra persona se vio o se movió. */
async function huboEfecto(
  prueba: Prueba,
  respuestas: Respuesta[],
  fotoAntes: string | null,
): Promise<boolean> {
  if ('quedoHecho' in prueba) return prueba.quedoHecho()
  if ('ajeno' in prueba) {
    const { contenido, foto } = prueba.ajeno
    return respuestas.some(({ texto }) => texto.includes(contenido)) || foto() !== fotoAntes
  }
  return respuestas.some(({ codigo }) => codigo < 300) && (await prueba.trajo(respuestas))
}

async function probar(
  prueba: Prueba,
  accion: AccionEsperada,
  esperado: Exclude<Permiso, 'sin definir'>,
  conSesion: boolean,
  rutas: Ruta[],
): Promise<Veredicto> {
  if (esperado === 'si' && prueba.siNoCuenta !== undefined) {
    return { estado: prueba.siNoCuenta.noCuenta, detalle: prueba.siNoCuenta.porque }
  }
  if (esperado === 'si' && prueba.siNoSePuede !== undefined) return sinProbar(prueba.siNoSePuede)
  if ('quedoHecho' in prueba && (await prueba.quedoHecho())) {
    return sinProbar('el escenario ya daba por hecho el cambio antes de hacerlo')
  }
  const fotoAntes = 'ajeno' in prueba ? prueba.ajeno.foto() : null
  if ('ajeno' in prueba && fotoAntes?.includes(prueba.ajeno.contenido) !== true) {
    return { estado: 'falla', detalle: 'el escenario no dejó en la base lo de otra persona' }
  }
  const oculto = esperado === 'oculto' ? prueba.oculto : undefined
  const fotoDelOculto = oculto === undefined ? null : oculto.foto()
  const respuestas = await prueba.hacer()
  const llamadas = respuestas.map((r) => rutaDelPedido(rutas, r.metodo, r.camino))
  const salteadas = accion.rutas.filter((ruta) => !llamadas.includes(ruta))
  if (salteadas.length > 0) return sinProbar(`el escenario no llamó a ${salteadas.join(', ')}`)
  const tuvoEfecto = await huboEfecto(prueba, respuestas, fotoAntes)
  const veredicto = juzgar({
    esperado,
    llamadas: respuestas.map(llamada),
    tuvoEfecto,
    conSesion: conSesion && prueba.cortaLaSesion !== true,
    regla: accion.regla,
    respuestas: accion.respuestas,
    conAjeno: fotoAntes !== null,
    oculto:
      oculto === undefined || fotoDelOculto === null
        ? undefined
        : await compararConInexistente(oculto, respuestas, fotoDelOculto),
  })
  const problema = (await prueba.ademas?.(respuestas)) ?? null
  if (problema !== null) {
    return { estado: 'falla', detalle: `${problema}. ${resumen(respuestas)}` }
  }
  const nota = prueba.nota?.() ?? null
  const detalle = [veredicto.detalle, nota].filter((parte) => parte !== null).join('. ')
  if (veredicto.estado !== 'falla')
    return { ...veredicto, detalle: detalle === '' ? null : detalle }
  return { ...veredicto, detalle: `${detalle}. ${resumen(respuestas)}` }
}

/** Corre una celda. Nunca tira: lo que se rompe al preparar queda "sin probar" con su motivo. */
export async function correrCelda(
  accion: AccionEsperada,
  contexto: Contexto,
  escenario: Escenarios[string] | undefined,
  rutas: Ruta[],
): Promise<Celda> {
  const esperado = permisoDe(accion, contexto.usuario)
  const celda = (veredicto: Veredicto): Celda => ({
    accion: accion.id,
    usuario: contexto.usuario,
    esperado,
    ...veredicto,
  })
  if (esperado === 'sin definir') {
    return celda({ estado: 'sin definir', detalle: accion.nota ?? 'falta que lo definan' })
  }
  if (escenario === undefined) return celda(sinProbar('no tiene escenario'))
  if (typeof escenario !== 'function') {
    return celda(
      'noCuenta' in escenario
        ? { estado: escenario.noCuenta, detalle: escenario.porque }
        : sinProbar(escenario.sinProbar),
    )
  }

  let prueba: Prueba
  try {
    prueba = await escenario(contexto)
  } catch (error) {
    return celda(sinProbar(`no se pudo preparar: ${mensaje(error)}`))
  }
  let veredicto: Veredicto
  try {
    veredicto = await probar(prueba, accion, esperado, contexto.conSesion, rutas)
  } catch (error) {
    veredicto = { estado: 'falla', detalle: `se cortó al probarla: ${mensaje(error)}` }
  }
  try {
    await prueba.limpiar?.()
  } catch (error) {
    // Lo que quedó sucio puede falsear a las demás: esta celda no puede quedar en verde.
    veredicto = { estado: 'falla', detalle: `no se pudo dejar como estaba: ${mensaje(error)}` }
  }
  return celda(veredicto)
}
