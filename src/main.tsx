import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/globals.css'
import App from './app/App.tsx'
import ErrorBoundary from './components/ErrorBoundary.tsx'
import AppFallback from './components/AppFallback.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary fallback={<AppFallback />} onError={() => document.getElementById('boot-screen')?.remove()}>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
