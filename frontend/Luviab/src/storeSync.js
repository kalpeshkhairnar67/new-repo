// Website side: reads the product list that the admin saved in the backend,
// and puts it in the browser under "lv_products" (the key data.js already reads).
// The website never writes products back; only the admin panel does that.
import {api} from './api'

const KEY = 'lv_products'
let lastRemote = null // what the backend had the last time we looked

async function fetchRemote() {
  const remote = await api('/api/store/products')
  return remote && Object.keys(remote).length > 0 ? JSON.stringify(remote) : null
}

// Called once before the app loads (data.js reads the products when it loads).
export async function pullStore() {
  try {
    const json = await fetchRemote()
    if (json) {
      lastRemote = json
      localStorage.setItem(KEY, json)
    }
  } catch {
    // Backend not reachable: the website keeps working with the built-in / last saved products.
  }
}

// When the admin changes something, show it: check when the visitor comes back to the tab, and every 30 sec.
// The page reloads once (not while the visitor is in cart / checkout / payment).
export function watchStore() {
  let busy = false
  const check = async () => {
    if (busy || document.hidden) return
    busy = true
    try {
      const json = await fetchRemote()
      if (json && json !== lastRemote) {
        lastRemote = json
        localStorage.setItem(KEY, json)
        if (!/^\/(cart|checkout|pay)/.test(location.pathname)) location.reload()
      }
    } catch {
      // ignore: try again next time
    } finally {
      busy = false
    }
  }
  document.addEventListener('visibilitychange', check)
  setInterval(check, 30000)
}