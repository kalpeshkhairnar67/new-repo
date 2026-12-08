import { Btn } from '../ui'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth'
import { resolveUploadUrl } from '../../api'
import { useState } from 'react'
const menu = [
  ['/account', 'My Profile'],
  ['/account/orders', 'My Orders & Tracking'],
  ['/account/wallet', 'Wallet'],
  ['/account/competitions', 'Competitions'],
  ['/account/events', 'Events'],
  ['/account/services', 'Service Bookings'],
  ['/account/reviews', 'My Reviews'],
  ['/support', 'Support'],
]

const getInitials = user => {
  const name = String(user?.name || '').trim()
  if (name) {
    const parts = name.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    }
    return parts[0].slice(0, 2).toUpperCase()
  }
  const email = String(user?.email || '').trim()
  return email ? email[0].toUpperCase() : 'U'
}

export function ProfileMenu() {
  const { user, logout } = useAuth()
  const [o, setO] = useState(false)
  const go = useNavigate()
  return (
    <div
      className="relative"
      onMouseEnter={() => setO(true)}
      onMouseLeave={() => setO(false)}
      onKeyDown={e => e.key === 'Escape' && setO(false)}
    >
      <button
        type="button"
        aria-label="Profile"
        aria-haspopup="true"
        aria-expanded={o}
        onClick={() => setO(!o)}
        className="flex items-center gap-1.5 text-gray-700 transition hover:text-primary"
      >
        <span
          className={`flex h-8 w-8 items-center justify-center overflow-hidden rounded-full text-xs font-bold ${user ? 'bg-primary text-white' : 'border-2 border-current'}`}
        >
          {user && (user.avatarUrl || user.picture) ? (
            <img
              src={resolveUploadUrl(user.avatarUrl || user.picture)}
              alt={user.name || 'Profile'}
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : user ? (
            user.avatarInitials || getInitials(user)
          ) : (
            <svg
              viewBox="0 0 24 24"
              className="h-[18px] w-[18px]"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7" />
            </svg>
          )}
        </span>
      </button>
      {o && (
        <div className="absolute right-0 top-full z-50 w-64 pt-2" role="menu">
          <div className="rounded-xl border bg-white p-3 shadow-xl">
            {user ? (
              <>
                <div className="mb-1 flex items-center gap-3 border-b border-gray-100 px-2 pb-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-xs font-bold text-white">
                    {user.avatarUrl || user.picture ? (
                      <img
                        src={resolveUploadUrl(user.avatarUrl || user.picture)}
                        alt={user.name || 'Profile'}
                        className="h-full w-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      user.avatarInitials || getInitials(user)
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{user.name}</div>
                    <div className="truncate text-xs text-gray-500">{user.email}</div>
                  </div>
                </div>
                {menu.map(([t, x]) => (
                  <Link
                    key={t}
                    to={t}
                    onClick={() => setO(false)}
                    className="block rounded-lg px-3 py-2 text-sm hover:bg-pink-50"
                  >
                    {x}
                  </Link>
                ))}
                <Link
                  to="/wishlist"
                  onClick={() => setO(false)}
                  className="block rounded-lg px-3 py-2 text-sm hover:bg-pink-50"
                >
                  Wishlist
                </Link>
                <button
                  onClick={() => {
                    logout()
                    setO(false)
                    go('/')
                  }}
                  className="mt-1 block w-full rounded-lg border-t px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <div className="font-semibold">Welcome</div>
                <p className="mt-1 text-xs text-gray-500">
                  Log in to track orders, use your wallet and save your wishlist.
                </p>
                <Btn to="/login" onClick={() => setO(false)} className="mt-3 w-full">
                  Login / Register
                </Btn>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
