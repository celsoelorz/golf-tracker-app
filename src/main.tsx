import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { requestPersistentStorage } from './storage/localStore'
import { registerSW } from 'virtual:pwa-register'

// Pide al navegador que no borre los datos de la app si se queda sin espacio.
void requestPersistentStorage()

// Service worker: la app funciona sin cobertura y, cuando publicas una versión
// nueva, se recarga sola. Los datos están en localStorage y la ronda sigue igual.
registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
