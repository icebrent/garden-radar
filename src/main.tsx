import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { AppDataProvider } from './hooks/AppDataProvider'
import { WeatherProvider } from './hooks/WeatherProvider'
import { ErrorBoundary } from './components/ErrorBoundary'
import { registerServiceWorker } from './pwa'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary><AppDataProvider><WeatherProvider><App /></WeatherProvider></AppDataProvider></ErrorBoundary>
  </StrictMode>,
)

void registerServiceWorker()
