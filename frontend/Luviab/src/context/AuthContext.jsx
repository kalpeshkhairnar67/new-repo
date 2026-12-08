import { createContext, useContext, useEffect, useState } from 'react'
import { api, getToken, setToken } from '../api'
import { loginApi, googleLoginApi, getMeApi, updateProfileApi } from '../services/authService'

const AuthContext = createContext(null)
export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

const loadStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

const getPrimaryRole = roles => {
  const normalized = Array.isArray(roles)
    ? roles.map(role => String(role).toUpperCase())
    : typeof roles === 'string'
      ? [roles.toUpperCase()]
      : []

  if (normalized.includes('SUPER_ADMIN')) return 'super'
  if (normalized.includes('ADMIN')) return 'admin'
  return 'buyer'
}

export const home = u => {
  if (!u) return '/'
  if (u.role === 'super' || u.role === 'admin') return '/admin'
  return '/'
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => loadStorage('user', null))
  const [cart, setCart] = useState(() => loadStorage('cart', []))
  const [wishlist, setWishlist] = useState(() => loadStorage('wishlist', []))
  const [notification, setNotification] = useState(null)

  const isMerchant = Boolean(
    user?.roles?.some(r => String(r).toUpperCase() === 'MERCHANT')
  )

  const notify = msg => {
    setNotification(msg)
    window.clearTimeout(notify.timer)
    notify.timer = window.setTimeout(() => setNotification(null), 3000)
  }

  // Sync state to localStorage
  useEffect(() => {
    if (user) {
      localStorage.setItem('user', JSON.stringify(user))
    } else {
      localStorage.removeItem('user')
    }
  }, [user])

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    localStorage.setItem('wishlist', JSON.stringify(wishlist))
  }, [wishlist])

  // Sync user profile on mount if token exists
  useEffect(() => {
    if (getToken()) {
      reloadUser()
      refreshCart()
      refreshWishlist()
    }
  }, [])

  const startSession = authResult => {
    const token = authResult?.accessToken || authResult?.token
    const userProfile = authResult?.user

    if (!token || !userProfile) {
      throw new Error('Authentication response is missing user profile.')
    }

    setToken(token)

    const backendRoles = Array.isArray(userProfile.roles)
      ? userProfile.roles
      : []

    const u = {
      id: userProfile.id,
      email: userProfile.email,
      role: getPrimaryRole(backendRoles),
      roles: backendRoles,
      name: userProfile.name,
      phone: userProfile.phone || '',
      gstin: userProfile.gstin || '',
      businessName: userProfile.businessName || '',
      businessType: userProfile.businessType || '',
      country: userProfile.country || '',
      city: userProfile.city || '',
      address: userProfile.address || '',
      businessAccount: Boolean(userProfile.businessAccount),
      merchantFundingStatus: userProfile.merchantFundingStatus,
      avatarUrl: userProfile.avatarUrl || '',
      avatarInitials: userProfile.avatarInitials || '',
    }

    localStorage.setItem('user', JSON.stringify(u))
    setUser(u)
    return u
  }

  const reloadUser = async () => {
    try {
      const me = await getMeApi()
      if (me) {
        const backendRoles = Array.isArray(me.roles) ? me.roles : []
        const u = {
          id: me.id,
          email: me.email,
          role: getPrimaryRole(backendRoles),
          roles: backendRoles,
          name: me.name,
          phone: me.phone || '',
          gstin: me.gstin || '',
          businessName: me.businessName || '',
          businessType: me.businessType || '',
          country: me.country || '',
          city: me.city || '',
          address: me.address || '',
          businessAccount: Boolean(me.businessAccount),
          merchantFundingStatus: me.merchantFundingStatus,
          avatarUrl: me.avatarUrl || '',
          avatarInitials: me.avatarInitials || '',
        }
        localStorage.setItem('user', JSON.stringify(u))
        setUser(u)
        return u
      }
    } catch (err) {
      console.error('Failed to reload user session:', err)
    }
    return null
  }

  const login = async (email, pw) => {
    const res = await loginApi(email, pw)
    const session = startSession(res)
    // Immediately fetch backend cart and wishlist upon login
    refreshCart()
    refreshWishlist()
    return session
  }

  const loginWithGoogle = async idToken => {
    const res = await googleLoginApi(idToken)
    const session = startSession(res)
    refreshCart()
    refreshWishlist()
    return session
  }

  const logout = () => {
    setToken(null)
    localStorage.removeItem('user')
    localStorage.removeItem('cart')
    localStorage.removeItem('wishlist')
    setUser(null)
    setCart([])
    setWishlist([])
  }

  const updateAccount = async form => {
    try {
      const updated = await updateProfileApi({
        name: form.name?.trim(),
        phone: form.phone?.trim(),
        gstin: form.gstin !== undefined ? form.gstin.trim() : undefined,
      })
      if (updated) {
        await reloadUser()
      }
      notify('Profile updated')
      return ''
    } catch (err) {
      return err.message || 'Unable to update profile.'
    }
  }

  // Clean Cart management (no mock data)
  const sameLine = (i, id, size) => i.id === id && (i.size || '') === (size || '')

  const addToCart = (product, quantity, size) => {
    const sz = size || product.defSize || ''
    const variant = product.sizes?.find(item => item.l === sz) ||
      product.sizes?.find(item => item.isDefault) ||
      product.sizes?.[0]
    const stock = variant?.stock ?? product.stock ?? Infinity

    if (product.availableForSale === false || variant?.availableForSale === false || stock <= 0) {
      notify('Sorry, this product is out of stock')
      return
    }

    // Automatically enforce Minimum Order Quantity (MOQ)
    const minMoq = isMerchant
      ? (variant?.merchantMinLimit ?? product.merchantMinLimit ?? 10)
      : (variant?.customerMinLimit ?? product.customerMinLimit ?? 1)

    const addQty = quantity !== undefined && quantity !== null
      ? Math.max(minMoq, Number(quantity) || 1)
      : minMoq

    const currentQty = cart
      .filter(i => i.id === product.id)
      .reduce((n, i) => n + i.q, 0)

    if (currentQty + addQty > stock) {
      notify(
        `Only ${stock} available` +
        (currentQty ? ` (you already have ${currentQty} in your cart)` : ''),
      )
      return
    }

    setCart(prev => {
      const nextCart = prev.some(i => sameLine(i, product.id, sz))
        ? prev.map(i =>
          sameLine(i, product.id, sz)
            ? { ...i, variantId: variant?.id ?? i.variantId, q: i.q + addQty }
            : i,
        )
        : [...prev, { id: product.id, variantId: variant?.id ?? null, size: sz, q: addQty }]
      syncCart(nextCart)
      return nextCart
    })

    notify(`${product.name} added to cart`)
  }

  const setQty = (id, size, q) =>
    setCart(prev => {
      const nextCart = prev.map(i =>
        sameLine(i, id, size) ? { ...i, q: Math.max(1, q) } : i,
      )
      syncCart(nextCart)
      return nextCart
    })

  const removeItem = (id, size) =>
    setCart(prev => {
      const nextCart = prev.filter(i => !sameLine(i, id, size))
      syncCart(nextCart)
      return nextCart
    })

  const clearCart = () => {
    setCart([])
    syncCart([])
  }

  // Backend cart synchronization
  const syncCart = async (cartToSync) => {
    if (!getToken()) return
    const payload = cartToSync !== undefined ? cartToSync : cart
    try {
      await api('/api/store/cart/sync', {
        method: 'POST',
        body: payload,
      })
    } catch (err) {
      console.error('Failed to sync cart with backend:', err)
    }
  }

  const refreshCart = async () => {
    if (!getToken()) return
    try {
      const serverCart = await api('/api/store/cart')
      if (Array.isArray(serverCart)) {
        setCart(serverCart)
      }
    } catch (err) {
      console.error('Failed to refresh cart from backend:', err)
    }
  }

  // Wishlist management
  const toggleWishlist = async (productOrId, removeOnly = false) => {
    const rawId = typeof productOrId === 'object' && productOrId !== null
      ? productOrId.id
      : productOrId
    const id = Number(rawId)
    if (!id || isNaN(id)) return

    let nextWishlist = []
    let added = false

    setWishlist(prev => {
      const exists = prev.some(x => Number(x) === id)
      if (exists) {
        nextWishlist = prev.filter(x => Number(x) !== id)
        added = false
      } else if (!removeOnly) {
        nextWishlist = [...prev, id]
        added = true
      } else {
        nextWishlist = prev
        added = false
      }
      return nextWishlist
    })

    const title = typeof productOrId === 'object' && productOrId?.name
      ? productOrId.name
      : 'Item'

    notify(added ? `${title} added to wishlist` : `${title} removed from wishlist`)

    if (getToken()) {
      try {
        await api(`/api/store/wishlist/toggle/${id}`, { method: 'POST' })
      } catch (err) {
        console.error('Failed to sync wishlist with backend:', err)
      }
    }
  }

  const refreshWishlist = async () => {
    if (!getToken()) return
    try {
      const serverWishlist = await api('/api/store/wishlist')
      if (Array.isArray(serverWishlist)) {
        setWishlist(serverWishlist.map(Number))
      }
    } catch (err) {
      console.error('Failed to refresh wishlist from backend:', err)
    }
  }

  const value = {
    user,
    setUser,
    isMerchant,
    login,
    loginWithGoogle,
    logout,
    reloadUser,
    updateAccount,
    cart,
    setCart,
    addToCart,
    setQty,
    removeItem,
    clearCart,
    syncCart,
    refreshCart,
    wishlist,
    toggleWishlist,
    toggleWish: toggleWishlist,
    refreshWishlist,
    regs: [],
    addReg: () => {},
    wallet: { balance: 0 },
    settings: {
      legal: 'Laviab Cosmetics Private Limited',
      saddr: 'Plot No. 42, Hinjawadi Phase 1, Pune, Maharashtra, 411057, India',
      gstin: '',
    },
    orders: [],
    reviews: {},
    addReview: () => {},
    notification,
    toast: notification,
    notify,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
