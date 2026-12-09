import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { trackGlassHighlight } from './lib/glass'
import './styles/index.css'

trackGlassHighlight()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
