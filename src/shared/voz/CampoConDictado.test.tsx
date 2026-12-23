import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { CampoConDictado } from './CampoConDictado'
import type { Reconocimiento } from './reconocimiento'

const enCurso: Reconocimiento[] = []

class ReconocimientoFalso implements Reconocimiento {
  lang = ''
  continuous = false
  interimResults = false
  onresult: Reconocimiento['onresult'] = null
  onerror: Reconocimiento['onerror'] = null
  onend: Reconocimiento['onend'] = null
  start = () => {
    enCurso.push(this)
  }
  stop = () => {
    this.onend?.()
  }
  abort = () => undefined
}

function frase(transcript: string): SpeechRecognitionResultList {
  const alternativa = { transcript, confidence: 1 }
  const resultado = {
    0: alternativa,
    length: 1,
    isFinal: true,
    item: () => alternativa,
    [Symbol.iterator]: () => [alternativa][Symbol.iterator](),
  }
  return {
    0: resultado,
    length: 1,
    item: () => resultado,
    [Symbol.iterator]: () => [resultado][Symbol.iterator](),
  }
}

function Campo() {
  const [texto, setTexto] = useState('Bajó de la batea.')
  return <CampoConDictado label="Comentario" maxLength={60} value={texto} onChange={setTexto} />
}

afterEach(() => {
  enCurso.length = 0
  vi.unstubAllGlobals()
})

it('lo que se dice se suma a lo ya escrito', async () => {
  vi.stubGlobal('webkitSpeechRecognition', ReconocimientoFalso)
  render(<Campo />)
  await userEvent.click(screen.getByRole('button', { name: 'Dictar el comentario' }))
  act(() => {
    enCurso[0]?.onresult?.({ resultIndex: 0, results: frase('le falta una rueda') })
    enCurso[0]?.onresult?.({ resultIndex: 0, results: frase('y un faro') })
  })
  expect(screen.getByLabelText('Comentario')).toHaveValue(
    'Bajó de la batea. le falta una rueda y un faro',
  )
  await userEvent.click(screen.getByRole('button', { name: /Escuchando/ }))
  expect(screen.getByRole('button', { name: 'Dictar el comentario' })).toBeInTheDocument()
})

it('si no se entiende, dice cómo seguir y el texto queda como estaba', async () => {
  vi.stubGlobal('webkitSpeechRecognition', ReconocimientoFalso)
  render(<Campo />)
  await userEvent.click(screen.getByRole('button', { name: 'Dictar el comentario' }))
  act(() => {
    enCurso[0]?.onerror?.({ error: 'network' })
    enCurso[0]?.onend?.()
  })
  expect(screen.getByText(/escribilo o sacá una foto/)).toBeInTheDocument()
  expect(screen.getByLabelText('Comentario')).toHaveValue('Bajó de la batea.')
})

it('donde el navegador no sabe escuchar, queda el campo para escribir', () => {
  render(<Campo />)
  expect(screen.getByLabelText('Comentario')).toBeInTheDocument()
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})
