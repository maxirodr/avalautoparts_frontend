import type { Route } from '@playwright/test'
import { responder } from './mockApi'
import { dato, lista } from './respuestas'

type Mandados = { clave: string; body: unknown }[]
type Manejador = (route: Route, body: unknown) => Promise<void>

const campo = (body: unknown, nombre: string): unknown =>
  typeof body === 'object' && body !== null ? Reflect.get(body, nombre) : undefined

interface Faltante {
  uuid: string
  pieza: Record<string, unknown>
  motivo: string
  foto_url: string | null
  origen: string
  estado: string
  resolucion: string | null
  nota: string | null
  resuelto_por: string | null
  resuelto_at: string | null
}

function faltante(uuid: string, nombre: string, cambios: Partial<Faltante> = {}): Faltante {
  return {
    uuid,
    pieza: {
      uuid: `pieza-de-${uuid}`,
      nombre,
      identificacion: 'RP 99001',
      rp: 99001,
      vehiculo: 'Volkswagen Amarok 2016',
      donde: 'Centro · Estante 7',
      situacion: 'en_estanteria',
    },
    motivo: 'No está en ese estante',
    foto_url: null,
    origen: 'registro',
    estado: 'abierto',
    resolucion: null,
    nota: null,
    resuelto_por: null,
    resuelto_at: null,
    ...cambios,
  }
}

const MENSAJES: Record<string, string> = {
  ubicacion_corregida: 'Ubicación corregida.',
  baja: 'Baja del stock aplicada.',
  aparecio: 'Quedó anotado que apareció.',
}

/** Una ficha de pieza completa, para registrar el faltante desde ahí. */
export const FICHA = {
  uuid: 'pieza-1',
  nombre: 'Puerta delantera izquierda',
  rp: 99001,
  oblea: 'ZZ00000021',
  codigo_historico: null,
  vehiculo: {
    uuid: 'caso-1',
    dominio: 'ZZ999ZZ',
    marca: 'Volkswagen',
    modelo: 'Amarok',
    version: null,
    anio: 2016,
    combustible: 'Diésel',
  },
  grupo: 'suelta',
  donde: 'estanteria',
  ubicacion: 'Centro · Estante 7',
  situacion: 'en_estanteria',
  confirmacion: 'confirmada',
  con_documentacion: true,
  estado_conservacion: 'bueno',
  tiene_documento_propio: false,
  habilitacion: 'habilitada',
  observacion: null,
  fotos: [],
  fotos_del_vehiculo: [],
  historia: [],
}

/**
 * El control de faltantes del servidor, simulado con sus respuestas: el resumen, las diferencias abiertas y resueltas,
 * la resolución (la que espera aprobación no se resuelve) y el registro desde la ficha de una pieza.
 */
export function faltantesSimulados(mandados: Mandados): Record<string, Manejador> {
  const faltantes = [
    faltante('faltante-1', 'Cremallera de dirección', { foto_url: '/api/v1/archivos/foto-1' }),
    faltante('faltante-2', 'Espejo exterior izquierdo', {
      origen: 'rechazo_orden',
      estado: 'esperando_aprobacion',
      motivo: 'No está en el vehículo',
    }),
  ]
  const fila = (uno: Faltante) => ({
    ...uno,
    autorizacion_uuid: uno.estado === 'esperando_aprobacion' ? 'autorizacion-1' : null,
    puede_resolver_ajuste: uno.estado === 'esperando_aprobacion',
    cuando: '2026-10-06T09:30:00-03:00',
    el_sistema_decia: 'Centro · Estante 7',
    registrado_por: 'Buscadora Prueba',
  })
  const manejadores: Record<string, Manejador> = {
    'GET /stock/piezas/pieza-1': dato(FICHA),
    'GET /stock/depositos': dato([
      {
        uuid: 'suc-centro',
        nombre: 'Centro',
        estanterias: [
          {
            uuid: 'est-2',
            nombre: 'Estante 8',
            tipo: 'estanteria',
            capacidad: null,
            ocupadas: 2,
            libres: null,
            activo: true,
          },
        ],
      },
    ]),
    'GET /stock/faltantes/resumen': (route) =>
      dato({
        dias: 30,
        registradas: faltantes.length,
        esperando_aprobacion: faltantes.filter((f) => f.estado === 'esperando_aprobacion').length,
        resueltas: faltantes.filter((f) => f.estado === 'resuelto').length,
        con_foto: faltantes.filter((f) => f.foto_url !== null).length,
      })(route),
    'GET /stock/faltantes': (route) => {
      const resueltos = new URL(route.request().url()).searchParams.get('estado') === 'resueltos'
      return lista(faltantes.filter((f) => (f.estado === 'resuelto') === resueltos).map(fila))(
        route,
      )
    },
    // El formulario con la foto no es JSON: se anota que salió y con qué motivo.
    'POST /stock/faltantes': (route, body) => {
      const texto = typeof body === 'string' ? body : ''
      mandados.push({
        clave: 'POST /stock/faltantes',
        body: {
          motivo: /name="motivo"\r\n\r\n([^\r]*)/.exec(texto)?.[1],
          pieza: /name="pieza"\r\n\r\n([^\r]*)/.exec(texto)?.[1],
          conFoto: texto.includes('name="foto"'),
        },
      })
      const data = { uuid: 'nuevo', estado: 'abierto', el_sistema_decia: FICHA.ubicacion }
      return responder(route, 201, {
        data: { ...data, con_foto: texto.includes('name="foto"') },
        message: 'Quedó registrado en el control de faltantes.',
      })
    },
  }
  for (const uno of faltantes) {
    manejadores[`POST /stock/faltantes/${uno.uuid}/resolucion`] = (route, body) => {
      mandados.push({ clave: `POST /stock/faltantes/${uno.uuid}/resolucion`, body })
      if (uno.estado === 'esperando_aprobacion') {
        return responder(route, 422, {
          message:
            'Este ajuste nace del rechazo de una orden: se aplica con la aprobación de un superior.',
          errors: { regla: 'faltante_espera_aprobacion' },
        })
      }
      const resolucion = String(campo(body, 'resolucion'))
      const nota = campo(body, 'nota')
      Object.assign(uno, {
        estado: 'resuelto',
        resolucion,
        nota: typeof nota === 'string' ? nota : null,
        resuelto_por: 'Supervisión Prueba',
        resuelto_at: '2026-10-06T15:00:00-03:00',
      })
      return responder(route, 200, {
        data: { uuid: uno.uuid, estado: 'resuelto', resolucion },
        message: MENSAJES[resolucion] ?? null,
      })
    }
  }
  return manejadores
}
