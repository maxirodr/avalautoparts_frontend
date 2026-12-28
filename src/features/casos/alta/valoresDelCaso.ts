import type { FichaDelCaso } from '../api/fichaApi'
import { CASO_VACIO, type CasoDelAlta } from './casoFormSchema'

const id = (item: { id: number } | null) => (item === null ? '' : String(item.id))
const numero = (texto: string) => (texto === '' ? null : Number(texto))
const opcional = (texto: string) => (texto === '' ? null : texto)

/** De la ficha que ya existe a los valores del formulario. */
export function valoresDeLaFicha(ficha: FichaDelCaso): CasoDelAlta {
  const v = ficha.vehiculo
  return {
    tipo_caso: ficha.tipo_caso?.valor ?? '',
    variante_08: ficha.variante_08?.valor ?? '',
    compania: ficha.compania?.uuid ?? '',
    tramitador: ficha.tramitador?.uuid ?? '',
    numero_siniestro: ficha.numero_siniestro ?? '',
    vehiculo:
      v === null
        ? CASO_VACIO.vehiculo
        : {
            dominio: v.dominio ?? '',
            marca_id: id(v.marca),
            modelo_id: id(v.modelo),
            submodelo: v.submodelo ?? '',
            anio: v.anio === null ? '' : String(v.anio),
            tipo_vehiculo: v.tipo_vehiculo ?? '',
            combustible_id: id(v.combustible),
            tiene_gnc: v.tiene_gnc,
            color_id: id(v.color),
            marca_motor: v.marca_motor ?? '',
            numero_motor: v.numero_motor ?? '',
            marca_chasis: v.marca_chasis ?? '',
            numero_chasis: v.numero_chasis ?? '',
          },
    formularios: Object.fromEntries(
      ficha.formularios.map((f) => [
        f.parte,
        {
          numero_formulario: f.numero_formulario ?? '',
          numero_control: f.numero_control ?? '',
          numero_certificado_baja: f.numero_certificado_baja ?? '',
          numero_tramite: f.numero_tramite ?? '',
          fecha: f.fecha ?? '',
        },
      ]),
    ),
    piezas_pedidas: ficha.piezas_pedidas,
    retiro_provincia_id: id(ficha.retiro.provincia),
    retiro_localidad: ficha.retiro.localidad ?? '',
    datos_retiro: ficha.retiro.datos ?? '',
    ubicacion_inicial: ficha.ubicacion_inicial ?? '',
    comentario: ficha.comentario ?? '',
  }
}

/**
 * De los valores del formulario a lo que pide el servidor. `partes`: los formularios que lleva el
 * tipo elegido (si se cambió de tipo, los que ya no van no se mandan).
 */
export function pedidoDelCaso(
  valores: CasoDelAlta,
  partes: readonly string[],
  borrador: string | null,
) {
  const { vehiculo } = valores
  return {
    tipo_caso: valores.tipo_caso,
    variante_08: opcional(valores.variante_08),
    compania: opcional(valores.compania),
    tramitador: opcional(valores.tramitador),
    numero_siniestro: opcional(valores.numero_siniestro),
    vehiculo: {
      ...vehiculo,
      marca_id: numero(vehiculo.marca_id),
      modelo_id: numero(vehiculo.modelo_id),
      anio: numero(vehiculo.anio),
      tipo_vehiculo: opcional(vehiculo.tipo_vehiculo),
      combustible_id: numero(vehiculo.combustible_id),
      color_id: numero(vehiculo.color_id),
    },
    formularios: partes.flatMap((parte) => {
      const formulario = valores.formularios[parte]
      return formulario === undefined
        ? []
        : [{ parte, ...formulario, fecha: opcional(formulario.fecha) }]
    }),
    piezas_pedidas: valores.piezas_pedidas,
    retiro_provincia_id: numero(valores.retiro_provincia_id),
    retiro_localidad: opcional(valores.retiro_localidad),
    datos_retiro: opcional(valores.datos_retiro),
    ubicacion_inicial: opcional(valores.ubicacion_inicial),
    comentario: opcional(valores.comentario),
    ...(borrador === null ? {} : { borrador }),
  }
}
