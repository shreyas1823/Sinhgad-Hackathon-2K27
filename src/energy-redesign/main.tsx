import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import EnergyRedesignPreview from './EnergyRedesignPreview'
import './redesign.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <EnergyRedesignPreview />
  </StrictMode>,
)
