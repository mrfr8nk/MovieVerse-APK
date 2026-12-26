import { QueryClient } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/plus-jakarta-sans'
import './index.css'
import { router } from './router'
import { applySettings } from './lib/settings'
import { installGlobalHaptics } from './lib/haptics'
import { onNotificationTap } from './lib/notify'

applySettings()
installGlobalHaptics()
onNotificationTap((id) => router.navigate({ to: '/title/$id', params: { id } }))

const WEEK = 7 * 24 * 3600_000
// Cache survives restarts and works offline: lists are shown instantly, then refreshed in the background.
const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 5 * 60_000, gcTime: WEEK, retry: 1, networkMode: 'offlineFirst', refetchOnWindowFocus: false } },
})
const persister = createSyncStoragePersister({ storage: window.localStorage, key: 'mv_query_cache_v1', throttleTime: 2000 })
const NO_CACHE = new Set(['media', 'suggestions', 'search'])   // signed/expiring or huge

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister, maxAge: WEEK, buster: '1',
      dehydrateOptions: { shouldDehydrateQuery: (q) => q.state.status === 'success' && !NO_CACHE.has(String(q.queryKey[0])) } }}>
      <RouterProvider router={router} />
    </PersistQueryClientProvider>
  </StrictMode>,
)
