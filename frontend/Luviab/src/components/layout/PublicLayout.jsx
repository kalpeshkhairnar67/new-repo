
import { Footer } from './Footer'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { Navbar } from './Navbar'
import { home, useAuth } from '../../auth'
import { useEffect, useState } from 'react'
import { getActivePromotionsApi } from '../../services/promotionService'
import Chatbot from '../../pages/home/Chatbot'

export function PublicLayout() {
  const { user, toast } = useAuth()
  const { pathname } = useLocation()
  const promo = pathname === '/' || pathname.startsWith('/products')

  const [ann, setAnn] = useState([])

  useEffect(() => {
    let active = true

    getActivePromotionsApi()
      .then(items => {
        if (active) {
          setAnn(
            (Array.isArray(items) ? items : [])
              .map(promotion => promotion.message || promotion.title)
              .filter(Boolean),
          )
        }
      })
      .catch(error => {
        console.error('Unable to load active offer announcements.', error)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  if (user && (user.role === 'admin' || user.role === 'super')) {
    return <Navigate to={home(user)} replace />
  }

  return (
    <div className="flex min-h-screen flex-col">

      {promo && ann.length > 0 && (
        <div className="overflow-hidden bg-[#f6e7c9] py-1.5 text-xs font-bold tracking-wide text-[#8c1d4f] sm:text-[13px]">
          <div className="animate-marquee flex w-max hover:[animation-play-state:paused]">
            {[0, 1].map(k => (
              <div key={k} className="flex">
                {[...ann, ...ann, ...ann].map((t, i) => (
                  <span key={i} className="whitespace-nowrap px-6">
                    {t}
                    <span className="pl-12 text-secondary">|</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      <Navbar />

      <main className="flex-1">
        <Outlet />
      </main>

      <Footer />

      {/* Floating Chatbot - Available on all public pages */}
      <Chatbot />

      {/* Toast */}
      <div className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-5 py-3 text-sm text-white shadow-lg transition ${toast ? 'opacity-100' : 'pointer-events-none translate-y-4 opacity-0'}`}>
        {toast}

        {typeof toast === 'string' && toast.toLowerCase().includes('cart') && (
          <Link to="/cart" className="ml-2 font-semibold text-pink-300">
            View cart
          </Link>
        )}

        {typeof toast === 'string' && toast.toLowerCase().includes('wishlist') && (
          <Link to="/wishlist" className="ml-2 font-semibold text-pink-300">
            View wishlist
          </Link>
        )}
      </div>

    </div>
  )
}
