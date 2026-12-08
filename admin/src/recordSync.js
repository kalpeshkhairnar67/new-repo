// // Admin side: shows the customers' orders and registrations that are saved in the backend,
// // and sends the admin's changes (status, courier, tracking number, note) back to the backend.
// //
// // The panel keeps orders in the browser under "orders" and registrations under "regs".
// //   - every 15 seconds (and when the admin comes back to the tab) the backend copy is put there
// //   - when the panel changes one of those fields, only that change is sent to the backend
// import {api, getToken} from './api'

// const ID = {orders: 'id', regs: 'no'}
// const FIELDS = {
//   orders: ['status', 'courier', 'trackingNo', 'adminNote'],
//   regs: ['status', 'adminNote'],
// }
// const nativeSet = Storage.prototype.setItem // writes that must not trigger the watcher
// const snap = {orders: new Map(), regs: new Map()} // id -> record as the backend has it
// let inflight = 0

// async function pullAll() {
//   if (!getToken() || inflight) return
//   let changed = false
//   for (const kind of Object.keys(ID)) {
//     let list
//     try {
//       list = await api(`/api/admin/store/records/${kind}`)
//     } catch {
//       continue // not an admin / backend down
//     }
//     if (!Array.isArray(list) || inflight) continue
//     snap[kind] = new Map(list.map(r => [r[ID[kind]], r]))
//     const json = JSON.stringify(list)
//     if (json !== localStorage.getItem(kind)) {
//       nativeSet.call(localStorage, kind, json)
//       changed = true
//     }
//   }
//   if (changed) window.dispatchEvent(new Event('lv-sync'))
// }

// function onWrite(kind, text) {
//   let list
//   try {
//     list = JSON.parse(text)
//   } catch {
//     return
//   }
//   if (!Array.isArray(list)) return
//   list.forEach(r => {
//     const id = r[ID[kind]]
//     const old = snap[kind].get(id)
//     if (!old) return
//     const patch = {}
//     FIELDS[kind].forEach(f => {
//       if ((r[f] ?? '') !== (old[f] ?? '')) patch[f] = r[f] ?? ''
//     })
//     if (!Object.keys(patch).length) return
//     inflight++
//     api(`/api/admin/store/records/${kind}/${encodeURIComponent(id)}`, {method: 'PATCH', body: patch})
//       .then(updated => snap[kind].set(id, updated))
//       .catch(() => {}) // the next refresh shows what the backend really has
//       .finally(() => {
//         inflight--
//         if (!inflight) pullAll()
//       })
//   })
// }

// export function startRecordSync() {
//   const prev = Storage.prototype.setItem // keep the product watcher working
//   Storage.prototype.setItem = function (k, v) {
//     prev.call(this, k, v)
//     if (this !== window.localStorage) return
//     if (ID[k]) onWrite(k, v)
//     else if (k === 'user') setTimeout(pullAll, 300) // just logged in
//   }
//   document.addEventListener('visibilitychange', () => {
//     if (!document.hidden) pullAll()
//   })
//   setInterval(() => {
//     if (!document.hidden) pullAll()
//   }, 15000)
//   pullAll()
// }

// Admin side: shows the customers' orders, registrations and reviews that are saved in the backend,
// and sends the admin's changes (status, courier, tracking number, note) back to the backend.
//
// The panel keeps them in the browser under "orders", "regs" and "reviews".
//   - every 15 seconds (and when the admin comes back to the tab) the backend copy is put there
//   - when the panel changes one of the fields below, only that change is sent to the backend
import {api, getToken} from './api'

const ID = {orders: 'id', regs: 'no', reviews: 'key'}
const FIELDS = {
  orders: ['status', 'courier', 'trackingNo', 'adminNote'],
  regs: ['status', 'adminNote'],
  reviews: ['status', 'adminNote'],
}
const nativeSet = Storage.prototype.setItem // writes that must not trigger the watcher
const snap = {orders: new Map(), regs: new Map(), reviews: new Map()} // id -> record as the backend has it
let inflight = 0

// reviews are kept in the browser as {productId: [review, ...]}, the others as a list
const toLocal = (kind, list) => {
  if (kind !== 'reviews') return list
  const o = {}
  list.forEach(r => {
    ;(o[r.pid] = o[r.pid] || []).push(r)
  })
  return o
}
const toList = (kind, v) => {
  if (kind !== 'reviews') return Array.isArray(v) ? v : []
  if (!v || typeof v !== 'object' || Array.isArray(v)) return []
  return Object.entries(v).flatMap(([pid, l]) =>
    (Array.isArray(l) ? l : []).map(r => ({...r, pid: Number(pid), key: r.key || pid + ':' + r.id})),
  )
}

async function pullAll() {
  if (!getToken() || inflight) return
  let changed = false
  for (const kind of Object.keys(ID)) {
    let list
    try {
      list = await api(`/api/admin/store/records/${kind}`)
    } catch {
      continue // not an admin / backend down
    }
    if (!Array.isArray(list) || inflight) continue
    snap[kind] = new Map(list.map(r => [r[ID[kind]], r]))
    const json = JSON.stringify(toLocal(kind, list))
    if (json !== localStorage.getItem(kind)) {
      nativeSet.call(localStorage, kind, json)
      changed = true
    }
  }
  if (changed) window.dispatchEvent(new Event('lv-sync'))
}

function onWrite(kind, text) {
  let value
  try {
    value = JSON.parse(text)
  } catch {
    return
  }
  toList(kind, value).forEach(r => {
    const id = r[ID[kind]]
    const old = snap[kind].get(id)
    if (!old) return
    const patch = {}
    FIELDS[kind].forEach(f => {
      if ((r[f] ?? '') !== (old[f] ?? '')) patch[f] = r[f] ?? ''
    })
    if (!Object.keys(patch).length) return
    inflight++
    api(`/api/admin/store/records/${kind}/${encodeURIComponent(id)}`, {method: 'PATCH', body: patch})
      .then(updated => snap[kind].set(id, updated))
      .catch(() => {}) // the next refresh shows what the backend really has
      .finally(() => {
        inflight--
        if (!inflight) pullAll()
      })
  })
}

export function startRecordSync() {
  const prev = Storage.prototype.setItem // keep the product watcher working
  Storage.prototype.setItem = function (k, v) {
    prev.call(this, k, v)
    if (this !== window.localStorage) return
    if (ID[k]) onWrite(k, v)
    else if (k === 'user') setTimeout(pullAll, 300) // just logged in
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) pullAll()
  })
  setInterval(() => {
    if (!document.hidden) pullAll()
  }, 15000)
  pullAll()
}