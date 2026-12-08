import React from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserRouter} from 'react-router-dom'
import './index.css'
import {pullStore, watchStore, refreshOnFocus} from './storeSync'

// The product data is read when the app files load, so the saved copy is fetched first
// (waits at most 4 seconds, so the panel still opens when the backend is slow or off).
async function start() {
  await Promise.race([pullStore(), new Promise(r => setTimeout(r, 4000))])
  watchStore()
  refreshOnFocus()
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
