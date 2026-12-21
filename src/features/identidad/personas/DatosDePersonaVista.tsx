import type { FichaDePersona } from './personasApi'

/** Los datos de alguien que no está al alcance de quien mira: se ven y no se tocan. */
export function DatosDePersonaVista({ persona }: { persona: FichaDePersona }) {
  const datos = [
    ['Usuario', persona.usuario],
    ['Correo', persona.email ?? 'Sin correo'],
    ['Área', persona.area?.nombre ?? 'Sin área'],
    [
      'Sucursales',
      persona.sucursales.length === 0
        ? 'Todas'
        : persona.sucursales.map(({ nombre }) => nombre).join(', '),
    ],
  ] as const
  return (
    <>
      <p>Podés ver a esta persona, pero no está entre las que podés cambiar.</p>
      <dl className="ficha-persona__datos">
        {datos.map(([titulo, valor]) => (
          <div key={titulo}>
            <dt>{titulo}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}
