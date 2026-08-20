import { useRef, useState } from 'react'
import { Layout, type MainPage } from './components/Layout'
import { AddPlantingPage, type AddPlantingPrefill } from './pages/AddPlantingPage'
import { ActivityDetailPage } from './pages/ActivityDetailPage'
import { CropDetailPage } from './pages/CropDetailPage'
import { PlantingDetailPage } from './pages/PlantingDetailPage'
import { PlantingsPage } from './pages/PlantingsPage'
import { RadarPage } from './pages/RadarPage'
import { RecordActivityPage } from './pages/RecordActivityPage'
import { SeasonPage, type SeasonUiState } from './pages/SeasonPage'
import type { SeasonRecommendation } from './models/seasonTypes'
import { SettingsPage } from './pages/SettingsPage'

type SourcePage = 'radar' | 'plantings'
type Route = { kind: 'main'; page: MainPage } | { kind: 'add'; source: Exclude<MainPage, 'add'>; prefill?: AddPlantingPrefill } | { kind: 'cropDetail'; cropId: string; recommendation: SeasonRecommendation; gardenId: string } | { kind: 'detail'; plantingId: string; source: SourcePage } | { kind: 'activity'; plantingId: string; source: SourcePage } | { kind: 'activityDetail'; plantingId: string; activityId: string; source: SourcePage }

export default function App() {
  const [route, setRoute] = useState<Route>({ kind: 'main', page: 'radar' }); const [seasonUi, setSeasonUi] = useState<SeasonUiState>({ category: 'all', expandedCropIds: [] }); const scrollPositions = useRef<Partial<Record<MainPage, number>>>({}); const detailScrollPosition = useRef(0)
  const activePage = route.kind === 'main' ? route.page : route.kind === 'add' ? 'add' : route.kind === 'cropDetail' ? 'season' : route.source
  const navigate = (page: MainPage) => { if (route.kind === 'main') scrollPositions.current[route.page] = window.scrollY; setRoute(page === 'add' ? { kind: 'add', source: route.kind === 'main' && route.page !== 'add' ? route.page : 'radar' } : { kind: 'main', page }); requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' })) }
  const openDetail = (plantingId: string, source: SourcePage) => { scrollPositions.current[source] = window.scrollY; setRoute({ kind: 'detail', plantingId, source }); window.scrollTo({ top: 0, behavior: 'auto' }) }
  const backToSource = (source: SourcePage) => { setRoute({ kind: 'main', page: source }); requestAnimationFrame(() => window.scrollTo({ top: scrollPositions.current[source] ?? 0, behavior: 'auto' })) }
  const backToDetail = (plantingId: string, source: SourcePage) => { setRoute({ kind: 'detail', plantingId, source }); requestAnimationFrame(() => window.scrollTo({ top: detailScrollPosition.current, behavior: 'auto' })) }
  let content
  if (route.kind === 'cropDetail') content = <CropDetailPage cropId={route.cropId} recommendation={route.recommendation} gardenId={route.gardenId} onBack={() => { setRoute({ kind: 'main', page: 'season' }); requestAnimationFrame(() => window.scrollTo({ top: scrollPositions.current.season ?? 0, behavior: 'auto' })) }} onStart={prefill => { setRoute({ kind: 'add', source: 'season', prefill }); window.scrollTo({ top: 0 }) }} />
  else if (route.kind === 'detail') content = <PlantingDetailPage plantingId={route.plantingId} onBack={() => backToSource(route.source)} onRecord={() => { setRoute({ kind: 'activity', plantingId: route.plantingId, source: route.source }); window.scrollTo({ top: 0 }) }} onOpenActivity={activityId => { detailScrollPosition.current = window.scrollY; setRoute({ kind: 'activityDetail', plantingId: route.plantingId, activityId, source: route.source }); window.scrollTo({ top: 0 }) }} />
  else if (route.kind === 'activity') content = <RecordActivityPage plantingId={route.plantingId} onBack={() => setRoute({ kind: 'detail', plantingId: route.plantingId, source: route.source })} onDone={() => setRoute({ kind: 'detail', plantingId: route.plantingId, source: route.source })} />
  else if (route.kind === 'activityDetail') content = <ActivityDetailPage plantingId={route.plantingId} activityId={route.activityId} onBack={() => backToDetail(route.plantingId, route.source)} onDeleted={() => backToDetail(route.plantingId, route.source)} />
  else if (route.kind === 'add') content = <AddPlantingPage prefill={route.prefill} onSettings={() => navigate('settings')} onCancel={() => navigate(route.source)} onCreated={id => openDetail(id, 'plantings')} />
  else if (route.page === 'radar') content = <RadarPage onAdd={() => navigate('add')} onOpen={id => openDetail(id, 'radar')} />
  else if (route.page === 'plantings') content = <PlantingsPage onAdd={() => navigate('add')} onOpen={id => openDetail(id, 'plantings')} />
  else if (route.page === 'add') content = null
  else if (route.page === 'season') content = <SeasonPage uiState={seasonUi} onUiState={setSeasonUi} onSettings={() => navigate('settings')} onDetail={(recommendation, gardenId) => { scrollPositions.current.season = window.scrollY; setRoute({ kind: 'cropDetail', cropId: recommendation.cropId, recommendation, gardenId }); window.scrollTo({ top: 0, behavior: 'auto' }) }} onStart={prefill => { scrollPositions.current.season = window.scrollY; setRoute({ kind: 'add', source: 'season', prefill }); window.scrollTo({ top: 0, behavior: 'auto' }) }} />
  else content = <SettingsPage />
  return <Layout page={activePage} onNavigate={navigate}>{content}</Layout>
}
