import { StartClient } from '@tanstack/react-start/client'
import { StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { startErrorReporting } from './lib/error-reporting'

startErrorReporting()

hydrateRoot(
  document,
  <StrictMode>
    <StartClient />
  </StrictMode>,
)
