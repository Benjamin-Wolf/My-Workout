import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.tsx'
import { applyAccent, getStoredAccentId } from './theme'

applyAccent(getStoredAccentId())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Install updates promptly: check for a new version whenever the app comes to the foreground and
// reload into it (the plugin is in autoUpdate mode), instead of needing two manual launches.
registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (!reg) return
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void reg.update()
    })
  },
})

// Ask the browser not to evict our IndexedDB data under storage pressure (best effort; Safari
// may still clear data for sites unused for a long time, so keep exporting backups).
navigator.storage?.persist?.().catch(() => {})
