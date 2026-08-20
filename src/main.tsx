import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { AppDataProvider } from './hooks/AppDataProvider'
import { WeatherProvider } from './hooks/WeatherProvider'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppDataProvider><WeatherProvider><App /></WeatherProvider></AppDataProvider>
  </StrictMode>,
)
