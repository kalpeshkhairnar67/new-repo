import {useNavigate} from 'react-router-dom'
import {useEffect, useRef, useState} from 'react'
import {api} from '../../api'
import {useOutside} from './useOutside'

const ago = value => {
  const minutes = Math.floor((Date.now() - new Date(value).getTime()) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hr ago`
  const days = Math.floor(hours / 24)
  return days === 1 ? 'yesterday' : `${days} days ago`
}

export function NotificationBell() {
  const go = useNavigate()
  const ref = useRef()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  useOutside(ref, () => setOpen(false), open)
  useEffect(() => { api('/api/admin/notifications').then(setItems).catch(() => setItems([])) }, [])
  const unread = items.filter(item => !item.read)
  const markAll = () => api('/api/admin/notifications/read-all', {method: 'POST'}).then(() => setItems(items.map(item => ({...item, read: true})))).catch(() => {})
  const openItem = item => {
    if (!item.read) api(`/api/admin/notifications/${item.id}/read`, {method: 'POST'}).catch(() => {})
    setItems(items.map(x => x.id === item.id ? {...x, read: true} : x))
    setOpen(false)
    go(item.targetUrl || '/')
  }
  return <div ref={ref} className="relative">
    <button type="button" aria-label={`Notifications${unread.length ? `, ${unread.length} new` : ''}`} onClick={() => setOpen(x => !x)} className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 shadow-sm">
      <span aria-hidden="true">🔔</span>
      {unread.length > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-white">{unread.length > 99 ? '99+' : unread.length}</span>}
    </button>
    {open && <div className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-2xl border bg-white shadow-xl sm:w-96">
      <div className="flex items-center justify-between border-b px-4 py-3"><div className="text-sm font-semibold text-[#2a1245]">Notifications</div><button type="button" disabled={!unread.length} onClick={markAll} className="text-xs font-medium text-primary disabled:text-gray-300">Mark all as read</button></div>
      <div className="max-h-96 overflow-y-auto">{!items.length ? <p className="px-4 py-8 text-center text-sm text-gray-500">No notifications yet.</p> : items.map(item => <button type="button" key={item.id} onClick={() => openItem(item)} className={`flex w-full items-start gap-3 border-b px-4 py-3 text-left hover:bg-pink-50 ${!item.read ? 'bg-pink-50/60' : ''}`}><span className="mt-0.5 shrink-0 rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-semibold text-purple-700">{item.title}</span><span className="min-w-0 flex-1"><span className={`block truncate text-sm ${!item.read ? 'font-semibold' : ''}`}>{item.message}</span><span className="text-xs text-gray-400">{ago(item.createdAt)}</span></span>{!item.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}</button>)}</div>
    </div>}
  </div>
}
