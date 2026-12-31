/** Las palabras del cliente para cada estado, como las manda el servidor. */
const PALABRAS: Record<string, string> = {
  esperando_autorizacion: 'Esperando autorización',
  pedida: 'Pedida',
  esperando_auto: 'Esperando el auto',
  en_desarme: 'En desarme',
  lista: 'Lista',
  rechazada: 'Rechazada',
  abierta: 'Esperando respuesta',
  respondida: 'Respondida',
  cerrada: 'Cerrada',
}

/** La palabra sigue al estado aunque la prueba lo cambie después. */
export function conSuPalabra<T extends { estado: string }>(algo: T) {
  return {
    ...algo,
    get estado_etiqueta(): string {
      return PALABRAS[this.estado] ?? this.estado
    },
  }
}
