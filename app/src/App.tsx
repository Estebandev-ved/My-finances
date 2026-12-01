import { lazy, Suspense, useCallback, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppEffects } from './components/AppEffects'
import { AuthGate } from './components/AuthGate'
import { CelebrationHost } from './components/CelebrationHost'
import { FlowHost } from './components/FlowHost'
import { GameEffects } from './components/GameEffects'
import { GiftHost } from './components/GiftHost'
import { Layout } from './components/Layout'
import { Splash } from './components/Splash'
import { SubPage } from './components/SubPage'
import { AuthProvider } from './lib/auth'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Home } from './pages/Home'
import { GoalsPage, More } from './pages/More'
import { CoolerPage } from './pages/Cooler'
import { Movements } from './pages/Movements'
import { NewTransaction } from './pages/NewTransaction'

const MapPage = lazy(() => import('./pages/MapPage').then((m) => ({ default: m.MapPage })))
const DuelPage = lazy(() => import('./pages/Duel').then((m) => ({ default: m.DuelPage })))
const PredictPage = lazy(() => import('./pages/Predict').then((m) => ({ default: m.PredictPage })))
const Savings = lazy(() => import('./pages/Savings').then((m) => ({ default: m.Savings })))
const Admin = lazy(() => import('./pages/Admin').then((m) => ({ default: m.Admin })))
const AchievementsPage = lazy(() => import('./pages/Achievements').then((m) => ({ default: m.AchievementsPage })))
const ProfilePage = lazy(() => import('./pages/Profile').then((m) => ({ default: m.ProfilePage })))
const AvatarEditorPage = lazy(() => import('./pages/AvatarEditor').then((m) => ({ default: m.AvatarEditorPage })))
const ChallengesPage = lazy(() => import('./pages/Challenges').then((m) => ({ default: m.ChallengesPage })))
const AssetsPage = lazy(() => import('./pages/Assets').then((m) => ({ default: m.AssetsPage })))
const ReviewPage = lazy(() => import('./pages/Review').then((m) => ({ default: m.ReviewPage })))
const HelpPage = lazy(() => import('./pages/Help').then((m) => ({ default: m.HelpPage })))
const IdeasPage = lazy(() => import('./pages/Ideas').then((m) => ({ default: m.IdeasPage })))
const GuessGamePage = lazy(() => import('./pages/GuessGame').then((m) => ({ default: m.GuessGamePage })))
const MarketPage = lazy(() => import('./pages/Market').then((m) => ({ default: m.MarketPage })))
const IncomePage = lazy(() => import('./pages/Income').then((m) => ({ default: m.IncomePage })))
const NovedadesPage = lazy(() => import('./pages/Novedades').then((m) => ({ default: m.NovedadesPage })))
const SimulatorPage = lazy(() => import('./pages/Simulator').then((m) => ({ default: m.SimulatorPage })))
const WorldPage = lazy(() => import('./pages/World').then((m) => ({ default: m.WorldPage })))
const WorldVisitPage = lazy(() => import('./pages/WorldVisit').then((m) => ({ default: m.WorldVisitPage })))
const ChainBadgesPage = lazy(() => import('./pages/ChainBadges').then((m) => ({ default: m.ChainBadgesPage })))
const LedgerPage = lazy(() => import('./pages/Ledger').then((m) => ({ default: m.LedgerPage })))
const WrappedPage = lazy(() => import('./pages/Wrapped').then((m) => ({ default: m.WrappedPage })))
const AutoRegisterPage = lazy(() => import('./pages/AutoRegister').then((m) => ({ default: m.AutoRegisterPage })))
const BusinessPage = lazy(() => import('./pages/Business').then((m) => ({ default: m.BusinessPage })))
const CategoriesPage = lazy(() => import('./pages/Categories').then((m) => ({ default: m.CategoriesPage })))
const CoachPage = lazy(() => import('./pages/Coach').then((m) => ({ default: m.CoachPage })))
const BudgetPage = lazy(() => import('./pages/Budget').then((m) => ({ default: m.BudgetPage })))
const InventoryPage = lazy(() => import('./pages/Inventory').then((m) => ({ default: m.InventoryPage })))
const RecurringPage = lazy(() => import('./pages/Recurring').then((m) => ({ default: m.RecurringPage })))
const ReportsPage = lazy(() => import('./pages/Reports').then((m) => ({ default: m.ReportsPage })))
const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })))

// viem pesa ~350 kB: la página de cripto se descarga solo al abrirla
const CryptoPage = lazy(() => import('./pages/Crypto').then((m) => ({ default: m.CryptoPage })))

const SPLASH_KEY = 'myfinance:splash-seen'

const splashSeen = () => {
  try {
    return sessionStorage.getItem(SPLASH_KEY) === '1'
  } catch {
    return false
  }
}

export default function App() {
  const [loading, setLoading] = useState(() => !splashSeen())
  const done = useCallback(() => {
    try {
      sessionStorage.setItem(SPLASH_KEY, '1')
    } catch {
      /* sin almacenamiento: el splash simplemente volverá a salir */
    }
    setLoading(false)
  }, [])

  if (loading) return <Splash onDone={done} />

  return (
    <AuthProvider>
      <AuthGate>
        <ErrorBoundary>
        <BrowserRouter>
          <AppEffects />
          <GameEffects />
          <FlowHost />
          <CelebrationHost />
          <GiftHost />
          <Suspense fallback={null}>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="mapa" element={<MapPage />} />
              <Route path="mapa/duelo" element={<DuelPage />} />
              <Route path="mapa/prediccion" element={<PredictPage />} />
              <Route path="movimientos" element={<Movements />} />
              <Route path="negocios" element={<BusinessPage />} />
              <Route path="ahorro" element={<Savings />} />
              <Route path="mas" element={<More />} />
              <Route path="mas/coach" element={<CoachPage />} />
              <Route path="mas/perfil" element={<ProfilePage />} />
              <Route path="mas/avatar"element={<AvatarEditorPage />} />
              <Route path="mas/logros" element={<AchievementsPage />} />
              <Route path="mas/retos" element={<ChallengesPage />} />
              <Route path="mas/rapido" element={<AutoRegisterPage />} />
              <Route path="mas/juego" element={<GuessGamePage />} />
              <Route path="mas/resena" element={<ReviewPage />} />
              <Route path="mas/ayuda" element={<HelpPage />} />
              <Route path="mas/ideas" element={<IdeasPage />} />
              <Route path="mas/ingresos" element={<IncomePage />} />
              <Route path="mas/mercado" element={<Suspense fallback={null}><MarketPage /></Suspense>} />
              <Route path="mas/mundo" element={<WorldPage />} />
              <Route path="mas/mundo/visita/:uid" element={<Suspense fallback={null}><WorldVisitPage /></Suspense>} />
              <Route path="mas/cripto" element={<Suspense fallback={null}><CryptoPage /></Suspense>} />
              <Route path="mas/historial" element={<LedgerPage />} />
              <Route path="mas/insignias" element={<ChainBadgesPage />} />
              <Route path="mas/simulador" element={<SimulatorPage />} />
              <Route path="mas/novedades" element={<NovedadesPage />} />
              <Route path="mas/metas" element={<GoalsPage />} />
              <Route path="mas/enfriador" element={<CoolerPage />} />
              <Route path="mas/presupuesto" element={<BudgetPage />} />
              <Route path="mas/recurrentes" element={<RecurringPage />} />
              <Route path="mas/inventario" element={<InventoryPage />} />
              <Route path="mas/patrimonio" element={<AssetsPage />} />
              <Route path="mas/reportes" element={<ReportsPage />} />
              <Route path="mas/categorias" element={<CategoriesPage />} />
              <Route
                path="mas/ajustes"
                element={
                  <SubPage title="Ajustes">
                    <Settings />
                  </SubPage>
                }
              />
              <Route path="admin" element={<Admin />} />
            </Route>
            <Route path="nuevo" element={<NewTransaction />} />
            <Route path="resumen" element={<WrappedPage />} />
          </Routes>
          </Suspense>
        </BrowserRouter>
        </ErrorBoundary>
      </AuthGate>
    </AuthProvider>
  )
}
