import React from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserRouter} from 'react-router-dom'
import './index.css'
import {pullStore, watchStore} from './storeSync'

// data.js reads the products when it loads, so the saved copy is fetched from the backend first
// (waits at most 4 seconds, so the site still opens when the backend is slow or off).
async function start() {
  const limit = new Promise(r => setTimeout(r, 4000))
  await Promise.race([pullStore(), limit])
  watchStore()
  const [{AuthProvider}, {default: App}] = await Promise.all([import('./auth'), import('./App')])
  createRoot(document.getElementById('root')).render(
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>,
  )
}
start()
