/** El papel que respalda una fecha. En este circuito toda fecha tiene el suyo. */
export function Comprobante({ url, de }: { url: string | null; de: string }) {
  if (url === null) return '—'
  return (
    <a
      className="data-table__link"
      href={url}
      target="_blank"
      rel="noreferrer"
      aria-label={`Abrir el comprobante de ${de}`}
    >
      Abrir
    </a>
  )
}
