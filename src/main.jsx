import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { loadRoster } from './data/roster.js'

const root = createRoot(document.getElementById('root'))

async function start() {
  root.render(<main role="status">Loading the 2026/27 roster…</main>)
  try {
    const players = await loadRoster()
    root.render(<StrictMode><App players={players} /></StrictMode>)
  } catch {
    root.render(<main role="alert">The roster could not load. Refresh the page to retry.</main>)
  }
}

start()
