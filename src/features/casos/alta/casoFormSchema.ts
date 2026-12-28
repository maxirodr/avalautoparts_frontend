import { z } from 'zod'

const corto = (max: number) => z.string().trim().max(max, `Puede tener hasta ${max} letras.`)

const formularioSchema = z.object({
  numero_formulario: corto(30),
  numero_control: corto(30),
  numero_certificado_baja: corto(30),
  numero_tramite: corto(30),
  fecha: z.string(),
})
export type FormularioDelAlta = z.infer<typeof formularioSchema>

/**
 * La forma del alta, permisiva: es la que se guarda como borrador a medio cargar.
 * Los `_id` y los uuid van como texto porque salen de listas; vacío = sin elegir.
 */
export const casoBorradorSchema = z.object({
  tipo_caso: z.string(),
  variante_08: z.string(),
  compania: z.string(),
  tramitador: z.string(),
  numero_siniestro: corto(40),
  vehiculo: z.object({
    dominio: corto(10),
    marca_id: z.string(),
    modelo_id: z.string(),
    submodelo: corto(80),
    anio: z.string().trim(),
    tipo_vehiculo: z.string(),
    combustible_id: z.string(),
    tiene_gnc: z.boolean(),
    color_id: z.string(),
    marca_motor: corto(40),
    numero_motor: corto(40),
    marca_chasis: corto(40),
    numero_chasis: corto(40),
  }),
  /** Por parte: el del vehículo, o el del chasis y el del motor cuando son dos. */
  formularios: z.record(z.string(), formularioSchema),
  piezas_pedidas: z.array(z.object({ pieza: z.string(), recuperable: z.boolean() })),
  retiro_provincia_id: z.string(),
  retiro_localidad: corto(80),
  datos_retiro: corto(2000),
  /** El lugar de la lista donde está el vehículo el día del alta, si se sabe. */
  ubicacion_inicial: z.string(),
  comentario: corto(2000),
})
export type CasoDelAlta = z.infer<typeof casoBorradorSchema>

const ANIO = /^(19|20)\d{2}$/

/** Lo que hace falta para mandarlo; el resto lo decide el servidor. */
export const casoFormSchema = casoBorradorSchema.superRefine(
  ({ tipo_caso, vehiculo }, contexto) => {
    const falla = (path: string[], message: string) => {
      contexto.addIssue({ code: 'custom', path, message })
    }
    if (tipo_caso === '') falla(['tipo_caso'], 'Elegí el tipo de caso.')
    if (vehiculo.dominio === '' && vehiculo.numero_chasis === '') {
      falla(['vehiculo', 'dominio'], 'Cargá el dominio o el número de chasis.')
    }
    if (vehiculo.anio !== '' && !ANIO.test(vehiculo.anio)) {
      falla(['vehiculo', 'anio'], 'Poné el año con cuatro números.')
    }
  },
)

export const FORMULARIO_VACIO: FormularioDelAlta = {
  numero_formulario: '',
  numero_control: '',
  numero_certificado_baja: '',
  numero_tramite: '',
  fecha: '',
}

export const CASO_VACIO: CasoDelAlta = {
  tipo_caso: '',
  variante_08: '',
  compania: '',
  tramitador: '',
  numero_siniestro: '',
  vehiculo: {
    dominio: '',
    marca_id: '',
    modelo_id: '',
    submodelo: '',
    anio: '',
    tipo_vehiculo: '',
    combustible_id: '',
    tiene_gnc: false,
    color_id: '',
    marca_motor: '',
    numero_motor: '',
    marca_chasis: '',
    numero_chasis: '',
  },
  formularios: {},
  piezas_pedidas: [],
  retiro_provincia_id: '',
  retiro_localidad: '',
  datos_retiro: '',
  ubicacion_inicial: '',
  comentario: '',
}

/** Los campos a los que el servidor les puede marcar un error. */
export const CAMPOS_DEL_CASO = [
  'tipo_caso',
  'variante_08',
  'compania',
  'tramitador',
  'numero_siniestro',
  'vehiculo.dominio',
  'vehiculo.marca_id',
  'vehiculo.modelo_id',
  'vehiculo.submodelo',
  'vehiculo.anio',
  'vehiculo.tipo_vehiculo',
  'vehiculo.combustible_id',
  'vehiculo.color_id',
  'vehiculo.marca_motor',
  'vehiculo.numero_motor',
  'vehiculo.marca_chasis',
  'vehiculo.numero_chasis',
  'retiro_provincia_id',
  'retiro_localidad',
  'datos_retiro',
  'ubicacion_inicial',
  'comentario',
] as const
