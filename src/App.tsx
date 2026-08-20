import { useState } from 'react'
import { Layout, type MainPage } from './components/Layout'
import { RadarPage } from './pages/RadarPage'
import { AddPlantingPage, PlantingsPage, SeasonPage, SettingsPage } from './pages/PlaceholderPages'

export default function App() {
  const [page, setPage] = useState<MainPage>('radar')
  const navigate = (next: MainPage) => { setPage(next); window.scrollTo({ top: 0, behavior: 'auto' }) }
  const content = page === 'radar' ? <RadarPage onAdd={() => navigate('add')} /> : page === 'plantings' ? <PlantingsPage /> : page === 'add' ? <AddPlantingPage /> : page === 'season' ? <SeasonPage /> : <SettingsPage />
  return <Layout page={page} onNavigate={navigate}>{content}</Layout>
}
