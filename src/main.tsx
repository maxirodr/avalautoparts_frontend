import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { AppProviders } from '@/app/providers/AppProviders'
import { router } from '@/app/router'
import '@/shared/tokens/tokens.css'
import '@/shared/tokens/base.css'

const rootElement = document.getElementById('root')
if (rootElement === null) throw new Error('Falta el elemento #root en index.html.')

createRoot(rootElement).render(
  <StrictMode>
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
)
