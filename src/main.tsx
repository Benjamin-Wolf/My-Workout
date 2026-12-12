import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Ask the browser not to evict our IndexedDB data under storage pressure (best effort; Safari
// may still clear data for sites unused for a long time, so keep exporting backups).
navigator.storage?.persist?.().catch(() => {})
