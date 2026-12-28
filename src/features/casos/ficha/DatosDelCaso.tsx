import { fecha } from '@/shared/format/fecha'
import type { FichaDelCaso } from '../api/fichaApi'
import { Datos } from '../componentes/Datos'

const juntar = (partes: readonly (string | null | undefined)[], separador = ' · ') =>
  partes.filter(Boolean).join(separador)

export function DatosDelCaso({ caso }: { caso: FichaDelCaso }) {
  const { vehiculo: v, tramitador, retiro } = caso
  return (
    <>
      <Datos
        items={[
          ['Dominio', v?.dominio],
          ['Tipo de caso', juntar([caso.tipo_caso?.etiqueta, caso.variante_08?.etiqueta])],
          ['Clasificación', caso.clasificacion_normativa.etiqueta],
          ['Alta del caso', caso.fecha_alta === null ? null : fecha(caso.fecha_alta)],
          ['Motor', juntar([v?.marca_motor, v?.numero_motor])],
          ['Chasis', juntar([v?.marca_chasis, v?.numero_chasis])],
          ['Submodelo', v?.submodelo],
          ['Color', v?.color?.nombre],
          ['GNC', v?.tiene_gnc === true ? 'Sí' : 'No'],
          ['Tramitador', juntar([tramitador?.nombre, tramitador?.email])],
          ['Se retira de', juntar([retiro.localidad, retiro.provincia?.nombre], ', ')],
          ['Datos para el retiro', retiro.datos],
          ['Comentario', caso.comentario],
        ]}
      />
      {caso.formularios.map((f) => (
        <section key={f.parte} aria-label={`Formulario · ${f.parte_etiqueta}`}>
          <h2 className="casos-subtitulo">Formulario · {f.parte_etiqueta}</h2>
          <Datos
            items={[
              ['Número de formulario', f.numero_formulario],
              ['Número de control', f.numero_control],
              ['Certificado de baja', f.numero_certificado_baja],
              ['Número de trámite', f.numero_tramite],
              ['Fecha', f.fecha === null ? null : fecha(f.fecha)],
            ]}
          />
        </section>
      ))}
    </>
  )
}
