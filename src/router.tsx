import { Outlet, createHashHistory, useRouterState, createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { App as CapApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { Ambient } from '@/components/site/ambient'
import { Splash } from '@/components/site/splash'
import { TabBar } from '@/components/site/tabbar'
import { HomePage } from '@/pages/home'
import { BrowsePage } from '@/pages/browse'
import { TrendingPage } from '@/pages/trending'
import { SavedPage } from '@/pages/saved'
import { SettingsPage } from '@/pages/settings'
import { DetailsPage } from '@/pages/details'
import { WatchPage } from '@/pages/watch'
import { NotFoundPage } from '@/pages/not-found'

function Layout() {
  const [ready, setReady] = useState(false)
  const path = useRouterState({ select: (x) => x.location.pathname })
  useEffect(() => { document.getElementById('scroller')?.scrollTo({ top: 0 }) }, [path])
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const h = CapApp.addListener('backButton', ({ canGoBack }) => { if (canGoBack) window.history.back(); else CapApp.exitApp() })
    return () => { h.then((x) => x.remove()) }
  }, [])
  return (
    <>
      <Ambient />
      <Splash onDone={() => setReady(true)} />
      <div className={`relative z-10 h-full overflow-y-auto overflow-x-hidden safe-bottom transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`} id="scroller">
        <div key={path} className="page-in"><Outlet /></div>
      </div>
      <TabBar />
    </>
  )
}

const rootRoute = createRootRoute({ component: Layout, notFoundComponent: NotFoundPage })
const searchRoute = createRoute({
  getParentRoute: () => rootRoute, path: '/browse', component: BrowsePage,
  validateSearch: (s: Record<string, unknown>) => ({ q: typeof s.q === 'string' ? s.q : '', type: (s.type === 'SERIES' ? 'SERIES' : 'MOVIES') as 'MOVIES' | 'SERIES' }),
})
const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: HomePage })
const trendingRoute = createRoute({ getParentRoute: () => rootRoute, path: '/trending', component: TrendingPage })
const savedRoute = createRoute({ getParentRoute: () => rootRoute, path: '/saved', component: SavedPage, validateSearch: (s: Record<string, unknown>) => ({ tab: s.tab === 'downloads' ? 'downloads' : 'list' }) })
const settingsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/settings', component: SettingsPage })
const detailsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/title/$id', component: DetailsPage })
const watchRoute = createRoute({ getParentRoute: () => rootRoute, path: '/watch/$id', component: WatchPage })
const routeTree = rootRoute.addChildren([indexRoute, searchRoute, trendingRoute, savedRoute, settingsRoute, detailsRoute, watchRoute])

export const router = createRouter({ routeTree, history: createHashHistory(), defaultPreload: 'intent' })
declare module '@tanstack/react-router' { interface Register { router: typeof router } }
