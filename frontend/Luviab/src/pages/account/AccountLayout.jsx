import { Card } from '../../components/ui'
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth'
import { resolveUploadUrl } from '../../api'

const links = [
  ['/account', 'My Profile'],
  ['/account/business-status', 'Business Registration Status'],
  // ['/account/beauty-profile', 'My Beauty Profile'],
  ['/account/orders', 'My Orders & Tracking'],
  ['/account/wallet', 'Wallet'],
  ['/account/rewards', 'Rewards & Loyalty'],
  ['/account/coupons', 'Coupons & Offers'],
  ['/account/gift-cards', 'Gift Cards'],
  ['/account/reviews', 'My Reviews & Ratings'],
  ['/account/competitions', 'Competitions'],
  ['/account/events', 'Events'],
  ['/account/services', 'Service Bookings'],
  ['/account/notifications', 'Notifications'],
  ['/account/refer', 'Refer & Earn'],

]

export function AccountLayout() {
  const { user, logout } = useAuth()
  const go = useNavigate()
  const isBusiness = user.businessAccount || user.roles?.includes('MERCHANT')
  const accountLinks = isBusiness ? links : links.filter(([, label]) => label !== 'Business Registration Status')
  if (!user) return <Navigate to="/login" />
  return (
    <div className="bg-gradient-to-b from-pink-50 to-white">
      <div className="mx-auto grid max-w-[1440px] gap-6 px-4 sm:px-6 lg:px-10 py-8 md:grid-cols-[240px_1fr]">
        <Card className="h-fit border-pink-100 p-4">
          <div className="mb-4 flex items-center gap-3 border-b pb-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-lg font-semibold uppercase text-white">
              {user.avatarUrl ? (
                <img
                  src={resolveUploadUrl(user.avatarUrl)}
                  alt={user.name || 'Profile'}
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                user.avatarInitials || user.name?.[0] || 'U'
              )}
            </span>
            <div className="min-w-0">
              <div className="truncate font-semibold">{user.name}</div>
              <div className="truncate text-xs text-gray-500">{user.email}</div>
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto md:flex-col">
            {accountLinks.map(([t, l]) => (
              <NavLink
                key={t}
                to={t}
                end
                className={({ isActive }) =>
                  `shrink-0 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-primary/10 font-medium text-primary' : 'text-gray-600 hover:bg-gray-100'}`
                }
              >
                {l}
              </NavLink>
            ))}
            <button
              onClick={() => {
                logout()
                go('/')
              }}
              className="shrink-0 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
            >
              Logout
            </button>
          </nav>
        </Card>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
