// // Website side: keeps the customer's orders and registrations in the backend,
// // so the admin panel can see them, and the admin's changes (status, courier, tracking) come back here.
// //
// //   pullRecords()  : brings my records from the backend into the browser ("orders", "regs").
// //   watchRecords() : whenever the website saves "orders" or "regs", my new records are sent to the backend.
// //
// // The backend decides the status of an order. A customer can only cancel an order that is not shipped yet.
// import {api, getToken} from './api'

// const ID = {orders: r => r.id, regs: r => r.no}
// const nativeSet = Storage.prototype.setItem // writes that must not trigger the watcher
// const sent = new Map() // "kind:id" -> JSON text the backend already has

// const me = () => {
//   try {
//     return String((JSON.parse(localStorage.getItem('user')) || {}).email || '').trim().toLowerCase()
//   } catch {
//     return ''
//   }
// }
// const read = kind => {
//   try {
//     const v = JSON.parse(localStorage.getItem(kind))
//     return Array.isArray(v) ? v : []
//   } catch {
//     return []
//   }
// }
// const isMine = (kind, r, who) =>
//   String(kind === 'orders' ? r.email : r.ownerEmail || '').trim().toLowerCase() === who

// // Backend copy wins for the same id. Records the backend does not have yet stay.
// function merge(kind, remote) {
//   const idOf = ID[kind]
//   const ids = new Set(remote.map(idOf))
//   const next = [...remote, ...read(kind).filter(r => !ids.has(idOf(r)))]
//   remote.forEach(r => sent.set(kind + ':' + idOf(r), JSON.stringify(r)))
//   const json = JSON.stringify(next)
//   if (json !== localStorage.getItem(kind)) {
//     nativeSet.call(localStorage, kind, json)
//     window.dispatchEvent(new Event('lv-sync'))
//   }
// }

// async function push(kind) {
//   const who = me()
//   if (!who || !getToken()) return
//   const idOf = ID[kind]
//   const todo = read(kind).filter(
//     r => isMine(kind, r, who) && sent.get(kind + ':' + idOf(r)) !== JSON.stringify(r),
//   )
//   if (!todo.length) return
//   try {
//     const remote = await api(`/api/store/records/${kind}`, {method: 'POST', body: todo})
//     if (Array.isArray(remote)) merge(kind, remote)
//   } catch {
//     // Backend not reachable: it is sent again on the next save / refresh.
//   }
// }

// export async function pullRecords() {
//   if (!getToken() || !me()) return
//   for (const kind of Object.keys(ID)) {
//     try {
//       const remote = await api(`/api/store/records/${kind}/mine`)
//       if (Array.isArray(remote)) merge(kind, remote)
//     } catch {
//       // not logged in / backend down
//     }
//     await push(kind)
//   }
// }

// export function watchRecords() {
//   const prev = Storage.prototype.setItem // keep the other watchers working
//   const timers = {}
//   Storage.prototype.setItem = function (k, v) {
//     prev.call(this, k, v)
//     if (this !== window.localStorage) return
//     if (ID[k]) {
//       clearTimeout(timers[k])
//       timers[k] = setTimeout(() => push(k), 500)
//     } else if (k === 'user') {
//       setTimeout(pullRecords, 300) // just logged in
//     }
//   }
//   document.addEventListener('visibilitychange', () => {
//     if (!document.hidden) pullRecords()
//   })
//   setInterval(() => {
//     if (!document.hidden) pullRecords()
//   }, 20000)
// }

// Website side: keeps the customer's orders and registrations in the backend,
// so the admin panel can see them, and the admin's changes (status, courier, tracking) come back here.
//
//   pullRecords()  : brings my records from the backend into the browser ("orders", "regs").
//   watchRecords() : whenever the website saves "orders" or "regs", my new records are sent to the backend.
//
// The backend decides the status of an order. A customer can only cancel an order that is not shipped yet.
// Reviews: a customer's review goes to the backend as Pending; after the admin approves it, everybody sees it.
import {api, getToken} from './api'

const ID = {orders: r => r.id, regs: r => r.no}
const nativeSet = Storage.prototype.setItem // writes that must not trigger the watcher
const sent = new Map() // "kind:id" -> JSON text the backend already has

const me = () => {
  try {
    return String((JSON.parse(localStorage.getItem('user')) || {}).email || '').trim().toLowerCase()
  } catch {
    return ''
  }
}
const read = kind => {
  try {
    const v = JSON.parse(localStorage.getItem(kind))
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
const isMine = (kind, r, who) =>
  String(kind === 'orders' ? r.email : r.ownerEmail || '').trim().toLowerCase() === who

// Backend copy wins for the same id. Records the backend does not have yet stay.
function merge(kind, remote) {
  const idOf = ID[kind]
  const ids = new Set(remote.map(idOf))
  const next = [...remote, ...read(kind).filter(r => !ids.has(idOf(r)))]
  remote.forEach(r => sent.set(kind + ':' + idOf(r), JSON.stringify(r)))
  const json = JSON.stringify(next)
  if (json !== localStorage.getItem(kind)) {
    nativeSet.call(localStorage, kind, json)
    window.dispatchEvent(new Event('lv-sync'))
  }
}

async function push(kind) {
  const who = me()
  if (!who || !getToken()) return
  const idOf = ID[kind]
  const todo = read(kind).filter(
    r => isMine(kind, r, who) && sent.get(kind + ':' + idOf(r)) !== JSON.stringify(r),
  )
  if (!todo.length) return
  try {
    const remote = await api(`/api/store/records/${kind}`, {method: 'POST', body: todo})
    if (Array.isArray(remote)) merge(kind, remote)
  } catch {
    // Backend not reachable: it is sent again on the next save / refresh.
  }
}

// ---- reviews: the browser keeps them as {productId: [review, ...]}
const readReviews = () => {
  try {
    const v = JSON.parse(localStorage.getItem('reviews'))
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  } catch {
    return {}
  }
}
const mineReview = (r, who) => String(r.email || '').trim().toLowerCase() === who

async function pullReviews() {
  let pub
  try {
    pub = await api('/api/store/reviews') // approved reviews of everybody (public)
  } catch {
    return
  }
  if (!Array.isArray(pub)) return
  const who = me()
  let own = []
  if (who && getToken()) {
    try {
      const r = await api('/api/store/records/reviews/mine') // all my reviews (also Pending / Rejected)
      if (Array.isArray(r)) own = r
    } catch {
      // ignore
    }
  }
  const byKey = new Map()
  pub.forEach(r => byKey.set(r.key, r))
  own.forEach(r => {
    byKey.set(r.key, r)
    sent.set('reviews:' + r.key, JSON.stringify(r))
  })
  // my reviews that are not in the backend (yet) stay as they are
  Object.entries(readReviews()).forEach(([pid, list]) =>
    (Array.isArray(list) ? list : []).forEach(r => {
      const key = pid + ':' + r.id
      if (who && mineReview(r, who) && !byKey.has(key)) byKey.set(key, {...r, pid: Number(pid), key})
    }),
  )
  const next = {}
  byKey.forEach(r => {
    ;(next[r.pid] = next[r.pid] || []).push(r)
  })
  const json = JSON.stringify(next)
  if (json !== localStorage.getItem('reviews')) {
    nativeSet.call(localStorage, 'reviews', json)
    window.dispatchEvent(new Event('lv-sync'))
  }
}

async function pushReviews() {
  const who = me()
  if (!who || !getToken()) return
  const todo = []
  Object.entries(readReviews()).forEach(([pid, list]) =>
    (Array.isArray(list) ? list : []).forEach(r => {
      if (!mineReview(r, who)) return
      const rec = {...r, pid: Number(pid), key: pid + ':' + r.id}
      if (sent.get('reviews:' + rec.key) !== JSON.stringify(rec)) todo.push(rec)
    }),
  )
  if (!todo.length) return
  try {
    await api('/api/store/records/reviews', {method: 'POST', body: todo})
  } catch {
    return // sent again on the next refresh
  }
  todo.forEach(rec => sent.set('reviews:' + rec.key, JSON.stringify(rec)))
}

export async function pullRecords() {
  if (!getToken() || !me()) return
  for (const kind of Object.keys(ID)) {
    try {
      const remote = await api(`/api/store/records/${kind}/mine`)
      if (Array.isArray(remote)) merge(kind, remote)
    } catch {
      // not logged in / backend down
    }
    await push(kind)
  }
  await pushReviews()
}

export function watchRecords() {
  const prev = Storage.prototype.setItem // keep the other watchers working
  const timers = {}
  Storage.prototype.setItem = function (k, v) {
    prev.call(this, k, v)
    if (this !== window.localStorage) return
    if (ID[k]) {
      clearTimeout(timers[k])
      timers[k] = setTimeout(() => push(k), 500)
    } else if (k === 'reviews') {
      clearTimeout(timers[k])
      timers[k] = setTimeout(pushReviews, 500)
    } else if (k === 'user') {
      setTimeout(pullRecords, 300) // just logged in
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) pullRecords()
  })
  setInterval(() => {
    if (!document.hidden) pullRecords()
  }, 20000)
}
