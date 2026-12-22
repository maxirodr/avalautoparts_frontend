import { Fragment } from 'react'
import type { Matriz, RolDeMatriz } from './matrizApi'
import { agruparPorArea, celdaHabilitada, columnaActual, type Edicion } from './matrizEdicion'

interface MatrizGridProps {
  matriz: Matriz
  edicion: Edicion
  onToggle: (rol: RolDeMatriz, clave: string) => void
  onEditarRol: (rol: RolDeMatriz) => void
}

function Candado() {
  return (
    <svg className="matriz__candado" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <rect
        x="3"
        y="7"
        width="10"
        height="7"
        rx="1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

/** El nombre del rol y lo que lo distingue. A quien administra áreas, por qué no lo puede cambiar. */
function MarcasDelRol({ rol, porArea }: { rol: RolDeMatriz; porArea: boolean }) {
  return (
    <>
      <span>{rol.nombre}</span>
      {rol.activo ? null : <span className="matriz__marca">inactivo</span>}
      {rol.solo_lectura ? <span className="matriz__marca">solo lectura</span> : null}
      {rol.externo ? <span className="matriz__marca">externo</span> : null}
      {porArea ? (
        <span className="matriz__marca">
          {rol.fijo ? 'fijo: no lo podés cambiar' : 'lo tenés vos: no lo podés cambiar'}
        </span>
      ) : null}
    </>
  )
}

/** La grilla roles × permisos (C.11). Encabezado y primera columna quedan fijos al desplazarse. */
export function MatrizGrid({ matriz, edicion, onToggle, onEditarRol }: MatrizGridProps) {
  const grupos = agruparPorArea(matriz.permisos)

  return (
    <div className="matriz__scroll" role="region" aria-label="Grilla de permisos">
      <table className="matriz__tabla">
        <thead>
          <tr>
            <th scope="col" className="matriz__esquina">
              Qué puede ver y qué puede hacer
            </th>
            {matriz.roles.map((rol) => (
              <th key={rol.uuid} scope="col" className="matriz__rol">
                {rol.editable ? (
                  <button
                    type="button"
                    className="matriz__rol-boton"
                    aria-label={`Opciones del rol ${rol.nombre}`}
                    onClick={() => {
                      onEditarRol(rol)
                    }}
                  >
                    <MarcasDelRol rol={rol} porArea={false} />
                  </button>
                ) : (
                  <span className="matriz__rol-boton">
                    <MarcasDelRol rol={rol} porArea={matriz.por_area} />
                  </span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grupos.map((grupo) => (
            <Fragment key={grupo.area}>
              <tr className="matriz__grupo">
                <th scope="colgroup" colSpan={matriz.roles.length + 1}>
                  {grupo.area}
                </th>
              </tr>
              {grupo.permisos.map((permiso) => (
                <tr key={permiso.clave}>
                  <th scope="row" className="matriz__permiso">
                    {permiso.protegido ? <Candado /> : null}
                    {permiso.descripcion}
                    {permiso.protegido ? (
                      <span className="matriz__nota">permiso protegido</span>
                    ) : null}
                  </th>
                  {matriz.roles.map((rol) => (
                    <td key={rol.uuid} className="matriz__celda">
                      <input
                        type="checkbox"
                        aria-label={`${permiso.descripcion} — ${rol.nombre}`}
                        checked={columnaActual(rol, edicion).has(permiso.clave)}
                        disabled={!celdaHabilitada(matriz, rol, permiso)}
                        onChange={() => {
                          onToggle(rol, permiso.clave)
                        }}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}
