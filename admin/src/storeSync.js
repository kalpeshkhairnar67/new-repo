// Admin side: keeps the store's product changes (added, edited, removed products) in the backend database,
// so the website can show what the admin saved.
//
// The admin panel keeps its product changes in the browser under the key "lv_products".
//   pullStore()      : before the panel opens, copies the saved copy from the backend into the browser.
//   watchStore()     : after that, every change to "lv_products" is also sent to the backend.
//   refreshOnFocus() : when the admin comes back to this tab, takes the backend copy if it changed
//                      (for example stock reduced by customer orders), so an old copy never overwrites it.
import {api, getToken} from './api'

const KEY = 'lv_products'
const nativeSet = Storage.prototype.setItem
let pending = false // a change is waiting to be sent

const read = () => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export async function pullStore() {
  try {
    const remote = await api('/api/store/products')
    const has = remote && Object.keys(remote).length > 0
    if (has) {
      // Catalogue rows may not have images yet. Keep the local catalogue image
      // instead of replacing it with an empty backend value.
      let local = {}
      try { local = JSON.parse(read() || '{}') || {} } catch {}
      const merged = {...remote, patch: {...(local.patch || {}), ...(remote.patch || {})}}
      Object.entries(merged.patch || {}).forEach(([id, product]) => {
        const old = (local.patch || {})[id]
        if (old && !product.img) merged.patch[id] = {...old, ...product, img: old.img}
      })
      nativeSet.call(localStorage, KEY, JSON.stringify(merged))
    } else if (read() && getToken()) {
      // The backend has nothing yet: send what this browser already has.
      await api('/api/admin/store/products', {method: 'PUT', body: JSON.parse(read())}).catch(() => {})
    }
  } catch {
    // Backend not reachable: the panel still works with the browser copy.
  }
}

export function watchStore() {
  const prev = Storage.prototype.setItem
  let timer
  Storage.prototype.setItem = function (k, v) {
    prev.call(this, k, v)
    if (k !== KEY || this !== window.localStorage) return
    pending = true
    clearTimeout(timer)
    timer = setTimeout(() => {
      let body
      try {
        body = JSON.parse(v)
      } catch {
        pending = false
        return
      }
      api('/api/admin/store/products', {method: 'PUT', body})
        .catch(() => {})
        .finally(() => {
          pending = false
        })
    }, 600)
  }
}

export function refreshOnFocus() {
  const check = async () => {
    if (document.hidden || pending || !getToken()) return
    if (/^\/admin\/products\/./.test(location.pathname)) return // do not reload while a product form is open
    try {
      const remote = await api('/api/store/products')
      if (!remote || !Object.keys(remote).length) return
      const json = JSON.stringify(remote)
      if (json === read()) return
      const last = Number(sessionStorage.getItem('lv_reload_at') || 0)
      if (Date.now() - last < 60000) return // never reload in a loop
      sessionStorage.setItem('lv_reload_at', String(Date.now()))
      nativeSet.call(localStorage, KEY, json)
      location.reload()
    } catch {
      // ignore
    }
  }
  document.addEventListener('visibilitychange', check)
}
