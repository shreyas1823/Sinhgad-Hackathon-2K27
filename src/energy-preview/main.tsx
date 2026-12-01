import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import EnergyPreview from './EnergyPreview'
import './preview.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <EnergyPreview />
  </StrictMode>,
)
