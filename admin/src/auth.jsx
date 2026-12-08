import {createContext, useContext, useEffect, useMemo, useRef, useState} from 'react'
import {products, upsertProduct, deleteProduct, setStockOf} from './data'
import {UPI_ID, PAYEE} from './config'
import {getToken, setToken} from './api'
import {
  loginApi,
  getMeApi,
  updateProfileApi,
  updatePasswordApi,
} from './services/authService'
import {getBuyersApi} from './services/orderService'
import {
  getAdminRegistrationsApi,
  toApiStatus,
  toUiStatus,
  updateAdminRegistrationStatusApi,
} from './services/registrationService'
import {
  getAdminsApi,
  createAdminApi,
  toggleAdminApi,
  updateAdminApi,
  deleteAdminApi,
} from './services/productService'

const Ctx = createContext({})
export const useAuth = () => useContext(Ctx) || {}

const load = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d
  } catch {
    return d
  }
}

const defOf = id => (products.find(p => p.id === id) || {}).defSize

const todayStr = () =>
  new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

// Convert backend roles into the primary role expected by the frontend.
const getPrimaryRole = roles => {
  const normalized = Array.isArray(roles)
    ? roles.map(role => String(role).toUpperCase())
    : typeof roles === 'string'
      ? [roles.toUpperCase()]
      : []

  if (normalized.includes('SUPER_ADMIN')) return 'super'
  if (normalized.includes('ADMIN')) return 'admin'

  if (normalized.some(role => !['CUSTOMER', 'MERCHANT'].includes(role))) return 'employee'

  return 'buyer'
}

const SEED_GST = 18

const seedLine = (name, q, price) => {
  const p = products.find(x => x.name === name)
  return {
    id: p ? p.id : 0,
    q,
    size: p ? p.defSize : '',
    price,
  }
}

const mkOrder = (n, customer, phone, date, status, lines, extra = {}) => ({
  id: '#ORD' + n,
  customer,
  phone,
  date,
  status,
  gst: SEED_GST,
  paid: true,
  method: 'Wallet',
  ref: 'WL' + (90000000 + n),
  address: 'Pune, Maharashtra',
  total: +(
    lines.reduce((a, [, q, pr]) => a + q * pr, 0) *
    (1 + SEED_GST / 100)
  ).toFixed(2),
  items: lines.map(l => seedLine(...l)),
  ...extra,
})

const seedOrders = [
  mkOrder(1014, 'Nisha Verma', '98340 10112', todayStr(), 'Pending', [
    ['Full Cover Concealer', 2, 449],
    ['Oil-Control Compact', 1, 549],
    ['Volume Boost Mascara', 1, 399],
  ]),
  mkOrder(1013, 'Pooja Deshmukh', '98500 99001', todayStr(), 'Delivered', [
    ['Vitamin C Serum', 2, 1299],
    ['Makeup Brush Set', 1, 1999],
  ]),
  mkOrder(1012, 'Ayesha Siddiqui', '90220 88990', '12 Oct 2026', 'Delivered', [
    ['Rose Perfume', 1, 2499],
    ['Hydrating Face Cream', 2, 999],
  ]),
  mkOrder(1011, 'Simran Kaur', '98760 77889', '11 Oct 2026', 'Pending', [
    ['Waterproof Eyeliner', 3, 299],
    ['Gel Finish Nail Polish', 2, 249],
  ]),
  mkOrder(1010, 'Kavya Nair', '98450 66778', '10 Oct 2026', 'Delivered', [
    ['Creamy Matte Lipstick', 2, 449],
    ['Glossy Shine Lip Gloss', 1, 349],
    ['Full Cover Concealer', 1, 449],
  ]),
  mkOrder(
    1009,
    'Meera Joshi',
    '98230 55667',
    '09 Oct 2026',
    'Cancelled',
    [
      ['Pastel Nail Polish Set', 1, 399],
      ['Berry Lip Balm', 2, 199],
    ],
    {cancelReason: 'Found a better price'},
  ),
  mkOrder(1008, 'Riya Patil', '99220 33445', '08 Oct 2026', 'Delivered', [
    ['Clay Detox Mask', 1, 599],
    ['Neem Purifying Face Wash', 2, 299],
    ['Gentle Foaming Cleanser', 1, 499],
  ]),
  mkOrder(1007, 'Zoya Mirza', '98111 22334', '07 Oct 2026', 'Pending', [
    ['Bright Eyes Cream', 2, 799],
    ['Sheet Mask Pack of 5', 3, 349],
  ]),
  mkOrder(1006, 'Aarti Kulkarni', '98900 45012', '06 Oct 2026', 'Delivered', [
    ['Makeup Brush Set', 1, 1999],
    ['Oil-Control Compact', 1, 549],
  ]),
  mkOrder(1005, 'Neha Rao', '97300 11820', '05 Oct 2026', 'Delivered', [
    ['Nude Eyeshadow Palette', 1, 999],
    ['Smudge-proof Kajal', 2, 199],
    ['Volume Boost Mascara', 1, 399],
  ]),
  mkOrder(
    1004,
    'Ali Raza',
    '90110 35792',
    '04 Oct 2026',
    'Cancelled',
    [['Night Repair Cream', 1, 1599]],
    {
      cancelReason: 'Ordered by mistake',
      email: 'buyer@laviab.ae',
    },
  ),
  mkOrder(1003, 'Sara Ahmed', '99700 24681', '03 Oct 2026', 'Pending', [
    ['Glow Skincare Kit', 1, 3299],
  ]),
  mkOrder(
    1002,
    'Fatima Khan',
    '98220 11457',
    '02 Oct 2026',
    'Pending',
    [
      ['Matte Lipstick Set', 1, 899],
      ['Velvet Red Lipstick', 2, 499],
    ],
    {email: 'buyer@laviab.ae'},
  ),
  mkOrder(
    1001,
    'Priya Sharma',
    '98765 43210',
    '01 Oct 2026',
    'Delivered',
    [
      ['Hydrating Face Cream', 1, 999],
      ['Vitamin C Serum', 1, 1299],
    ],
    {email: 'buyer@laviab.ae'},
  ),
]

// Only three order statuses are used.
export const ORDER_STATUS = ['Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled', 'Returned']

const normStatus = s =>
  ORDER_STATUS.includes(s) ? s : 'Pending'

// Demo orders are refreshed from the seed list.
// Existing statuses are preserved, and real orders are retained.
const migrateOrders = l =>
  (Array.isArray(l) ? l : [])
    .filter(o => !/^#ORD\d+$/.test(String(o.id))) // old demo orders
    .map(o => ({...o, status: normStatus(o.status)}))

const seedRegs = [
  {
    no: 'LV-205105',
    applicant: 'Simran Kaur',
    phone: '98760 77889',
    type: 'Competition',
    name: 'Modeling Competition',
    date: '10 Jan 2026',
    regDate: '03 Oct 2026',
    amount: 1200,
    status: 'Rejected',
  },
  {
    no: 'LV-205104',
    applicant: 'Kavya Nair',
    phone: '98450 66778',
    type: 'Competition',
    name: 'Beauty & Talent Show',
    date: '20 Dec 2025',
    regDate: '06 Oct 2026',
    amount: 1000,
    status: 'Pending',
  },
  {
    no: 'LV-205103',
    applicant: 'Zoya Mirza',
    phone: '98111 22334',
    type: 'Competition',
    name: 'Miss LuviaB 2025',
    date: '15 Nov 2025',
    regDate: '09 Oct 2026',
    amount: 1500,
    status: 'Approved',
  },
  {
    no: 'LV-205102',
    applicant: 'Aarti Kulkarni',
    phone: '98900 45012',
    type: 'Competition',
    name: 'Makeup Artistry Competition',
    date: '25 Jan 2026',
    regDate: '11 Oct 2026',
    amount: 1000,
    status: 'Confirmed',
  },
  {
    no: 'LV-205101',
    applicant: 'Neha Rao',
    phone: '97300 11820',
    type: 'Competition',
    name: 'Modeling Competition',
    date: '10 Jan 2026',
    regDate: todayStr(),
    amount: 1200,
    status: 'Confirmed',
  },
  {
    no: 'LV-204990',
    applicant: 'Priya Sharma',
    phone: '98765 43210',
    type: 'Competition',
    name: 'Beauty & Talent Show',
    date: '20 Dec 2025',
    regDate: '18 Dec 2025',
    amount: 1000,
    status: 'Pending',
  },
  {
    no: 'LV-204518',
    applicant: 'Priya Sharma',
    phone: '98765 43210',
    type: 'Competition',
    name: 'Miss LuviaB 2025',
    date: '15 Nov 2025',
    regDate: '10 Nov 2025',
    amount: 1500,
    status: 'Approved',
  },
]

// Demo registrations are refreshed; real registrations are retained.
const migrateRegs = l =>
  (Array.isArray(l) ? l : []).filter(r => !seedRegs.some(s => s.no === r.no)) // old demo registrations

const seedWallet = {
  balance: 5000,
  tx: [
    {
      id: 'T2',
      type: 'Order Payment',
      method: 'Wallet',
      amount: 2500,
      dir: 'debit',
      status: 'Approved',
      date: '12 Apr 2025',
      who: 'Priya Sharma',
    },
    {
      id: 'T1',
      type: 'Add Money',
      method: 'UPI',
      amount: 7500,
      dir: 'credit',
      status: 'Approved',
      date: '02 Apr 2025',
      who: 'Priya Sharma',
    },
  ],
}

const today = () =>
  new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

export function AuthProvider({children}) {
  const [user, setUser] = useState(() => load('user', null))
  const [cart, setCart] = useState(() => load('cart', []))
  const [wishlist, setWishlist] = useState(() => load('wishlist', []))
  const [orders, setOrders] = useState(() =>
    migrateOrders(load('orders', null)),
  )
  const [localRegs, setRegs] = useState(() =>
    migrateRegs(load('regs', null)),
  )
  const [apiRegs, setApiRegs] = useState([])
  const [buyers, setBuyers] = useState([])

  // Orders and registrations are kept in the backend: refresh when recordSync brings new data.
  useEffect(() => {
    const h = () => {
      setOrders(migrateOrders(load('orders', null)))
      setRegs(migrateRegs(load('regs', null)))
      setReviews(load('reviews', {}))
    }
    window.addEventListener('lv-sync', h)
    return () => window.removeEventListener('lv-sync', h)
  }, [])
  // Admin registrations are backend-owned. Do not merge browser/local state into the list.
  const regs = useMemo(() => apiRegs, [apiRegs])
  const [profile, setProfile] = useState(() => load('profile', {}))
  const [reviews, setReviews] = useState(() => load('reviews', {}))
  const [wallet, setWallet] = useState(() => load('wallet', seedWallet))
  const [admins, setAdmins] = useState([])
  const [settings, setSettings] = useState(() => {
    const savedSettings = load('settings', {})
    const savedLegal = savedSettings.legal
    return {
      gst: 18,
      upi: UPI_ID,
      payee: PAYEE,
      saddr: 'Pune, Maharashtra, India',
      ...savedSettings,
      legal:
        ['laviab.ae', 'luviab.ae'].includes(
          String(savedLegal || '').toLowerCase(),
        )
          ? 'LuviaB.ae'
          : savedLegal || 'LuviaB.ae',
      gstin:
        savedSettings.gstin === '27ABCDE1234F1Z5'
          ? ''
          : savedSettings.gstin || '',
    }
  })
  const [audit, setAudit] = useState(() => load('audit', []))
  const [, setPv] = useState(0)
  const bump = () => setPv(v => v + 1)
  const [toast, setToast] = useState('')
  const t = useRef()

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    localStorage.setItem('wishlist', JSON.stringify(wishlist))
  }, [wishlist])

  useEffect(() => {
    localStorage.setItem('orders', JSON.stringify(orders))
  }, [orders])

  useEffect(() => {
    localStorage.setItem('regs', JSON.stringify(localRegs))
  }, [localRegs])

  useEffect(() => {
    localStorage.setItem('profile', JSON.stringify(profile))
  }, [profile])

  useEffect(() => {
    localStorage.setItem('reviews', JSON.stringify(reviews))
  }, [reviews])

  useEffect(() => {
    localStorage.setItem('wallet', JSON.stringify(wallet))
  }, [wallet])

  useEffect(() => {
    localStorage.setItem('settings', JSON.stringify(settings))
  }, [settings])

  useEffect(() => {
    localStorage.setItem('audit', JSON.stringify(audit))
  }, [audit])

  const notify = m => {
    setToast(m)
    clearTimeout(t.current)
    t.current = setTimeout(() => setToast(''), 2200)
  }

  const log = (text, who) =>
    setAudit(x =>
      [
        {
          t: new Date().toISOString(),
          who: who || (user && user.name) || 'System',
          text,
        },
        ...x,
      ].slice(0, 300),
    )

  const fmt = iso =>
    new Date(iso).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })

  // Convert backend response into the user shape used by the app.
  const startSession = r => {
    // The backend may call the token field "accessToken" or "token".
    setToken(r.accessToken ?? r.token)

    const backendRoles = Array.isArray(r.user.roles)
      ? r.user.roles
      : []

    const u = {
      id: r.user.id,
      email: r.user.email,
      role: getPrimaryRole(backendRoles),
      roles: backendRoles,
      name: r.user.name,
      phone: r.user.phone || '',
      businessName: r.user.businessName || '',
      businessType: r.user.businessType || '',
          permissions: r.user.permissions || [],
    }

    localStorage.setItem('user', JSON.stringify(u))
    setUser(u)
    return u
  }

  const login = async (email, pw) => {
    const u = startSession(await loginApi(email, pw))

    if (u.role !== 'buyer') {
      log('Signed in', u.name)
    }

    return u
  }

  const logout = () => {
    setToken(null)
    localStorage.removeItem('user')
    setUser(null)
    setBuyers([])
    setAdmins([])
  }

  const same = (i, id, size) =>
    i.id === id && (i.size || defOf(i.id)) === size

  const addToCart = (p, q = 1, size) => {
    const sz = size || p.defSize
    const st = p.stock ?? Infinity

    if (st <= 0) {
      notify('Sorry, this product is out of stock')
      return
    }

    const have = cart
      .filter(i => i.id === p.id)
      .reduce((n, i) => n + i.q, 0)

    if (have + q > st) {
      notify(
        `Only ${st} available` +
          (have ? ` (you already have ${have} in your cart)` : ''),
      )
      return
    }

    setCart(c =>
      c.some(i => same(i, p.id, sz))
        ? c.map(i =>
            same(i, p.id, sz) ? {...i, q: i.q + q} : i,
          )
        : [...c, {id: p.id, size: sz, q}],
    )

    notify(`${p.name} (${sz}) added to cart`)
  }

  const setQty = (id, size, q) =>
    setCart(c =>
      c.map(i =>
        same(i, id, size) ? {...i, q: Math.max(1, q)} : i,
      ),
    )

  const removeItem = (id, size) =>
    setCart(c => c.filter(i => !same(i, id, size)))

  const clearCart = () => setCart([])

  const toggleWish = (p, silent) => {
    const on = wishlist.includes(p.id)

    setWishlist(w =>
      on ? w.filter(x => x !== p.id) : [...w, p.id],
    )

    if (!silent) {
      notify(on ? 'Removed from wishlist' : `${p.name} added to wishlist`)
    }
  }

  const addOrder = o => {
    setOrders(a => [o, ...a])

    if (o.paid) {
      o.items.forEach(i => {
        const p = products.find(x => x.id === i.id)

        if (p) {
          setStockOf(p.id, Math.max(0, (p.stock || 0) - i.q))
        }
      })

      bump()
    }
  }

  const payFromWallet = (amount, ref) => {
    if (wallet.balance < amount) return false

    setWallet(w => ({
      balance: +(w.balance - amount).toFixed(2),
      tx: [
        {
          id: 'T' + Date.now(),
          type: 'Order Payment',
          method: 'Wallet',
          amount,
          dir: 'debit',
          status: 'Approved',
          date: today(),
          who: user ? user.name : '',
          ref,
        },
        ...w.tx,
      ],
    }))

    return true
  }

  const topupWallet = (amount, method, ref) => {
    setWallet(w => ({
      balance: +(w.balance + amount).toFixed(2),
      tx: [
        {
          id: 'T' + Date.now(),
          type: 'Add Money',
          method,
          amount,
          dir: 'credit',
          status: 'Approved',
          date: today(),
          who: user ? user.name : '',
          ref,
        },
        ...w.tx,
      ],
    }))

    notify(`\u20b9${Number(amount).toLocaleString('en-IN')} added to your wallet`)
  }

  const requestTopup = (amount, method) =>
    setWallet(w => ({
      ...w,
      tx: [
        {
          id: 'T' + Date.now(),
          type: 'Add Money',
          method,
          amount,
          dir: 'credit',
          status: 'Pending',
          date: today(),
          who: user ? user.name : '',
        },
        ...w.tx,
      ],
    }))

  const setTopupStatus = (id, status) => {
    log(`Wallet top-up ${status.toLowerCase()}`)

    setWallet(w => {
      const x = w.tx.find(q => q.id === id)

      if (!x || x.status !== 'Pending') return w

      return {
        balance:
          status === 'Approved'
            ? +(w.balance + x.amount).toFixed(2)
            : w.balance,
        tx: w.tx.map(q => (q.id === id ? {...q, status} : q)),
      }
    })

    notify(`Top-up ${status.toLowerCase()}`)
  }

  const cancelOrder = (id, cancelReason, cancelFeedback) => {
    const o = orders.find(x => x.id === id)

    setOrders(a =>
      a.map(x =>
        x.id === id
          ? {...x, status: 'Cancelled', cancelReason, cancelFeedback}
          : x,
      ),
    )

    if (o && o.paid && o.status !== 'Cancelled') {
      o.items.forEach(i => {
        const p = products.find(x => x.id === i.id)

        if (p) {
          setStockOf(p.id, (p.stock || 0) + i.q)
        }
      })

      bump()
    }

    if (o && o.paid && o.method === 'Wallet') {
      setWallet(w => ({
        balance: +(w.balance + o.total).toFixed(2),
        tx: [
          {
            id: 'T' + Date.now(),
            type: 'Refund',
            method: 'Wallet',
            amount: o.total,
            dir: 'credit',
            status: 'Approved',
            date: today(),
            who: user ? user.name : '',
            ref: o.id,
          },
          ...w.tx,
        ],
      }))

      notify(
        `Order cancelled. \u20b9${Number(o.total).toLocaleString('en-IN')} refunded to your wallet`,
      )
    } else {
      notify('Order cancelled')
    }
  }

  // Status, courier, tracking number, note of an order (sent to the backend by recordSync)
  const updateOrder = (id, patch, text) => {
    setOrders(a => a.map(o => (o.id === id ? {...o, ...patch} : o)))
    notify(text || 'Order updated')
    log(`Order ${id} updated`)
  }

  const setOrderStatus = (id, status) => {
    setOrders(a =>
      a.map(o => (o.id === id ? {...o, status} : o)),
    )

    notify(`Order marked ${status}`)
    log(`Order ${id} marked ${status}`)
  }

  const addReg = r => setRegs(a => [r, ...a])

  const addReview = (pid, r) => {
    setReviews(x => ({
      ...x,
      [pid]: [{...r, status: 'Pending'}, ...(x[pid] || [])],
    }))

    notify('Thanks! Your review will appear after admin approval')
  }

  const setReviewStatus = (pid, id, status) => {
    log(`Review ${status.toLowerCase()} for product #${pid}`)

    setReviews(x => ({
      ...x,
      [pid]: (x[pid] || []).map(r =>
        r.id === id ? {...r, status} : r,
      ),
    }))

    notify(`Review ${status.toLowerCase()}`)
  }

  const setRegStatus = (no, status) => {
    const real = apiRegs.find(r => r.no === no)

    if (real) {
      updateAdminRegistrationStatusApi(real.id, toApiStatus(status))
        .then(() => loadRegs())
        .catch(e => notify(e.message || 'Could not update the registration'))
    } else {
      setRegs(a =>
        a.map(r => (r.no === no ? {...r, status} : r)),
      )
    }

    log(`Registration ${no} marked ${status}`)
  }

  const removeProduct = id => {
    const p = products.find(x => x.id === id)

    deleteProduct(id)
    bump()
    log(`Deleted product "${p ? p.name : id}"`)
  }

  const setStock = (id, n) => {
    const p = products.find(x => x.id === id)
    if (!p) return

    setStockOf(id, n)
    bump()
    log(`Stock of "${p.name}" set to ${n}`)
  }

  const loadAdmins = () =>
    getAdminsApi()
      .then(l =>
        setAdmins(
          l.map(a => ({
            id: a.id,
            email: a.email,
            name: a.name,
            phone: a.phone || '',
            role: a.role,
            active: a.active,
            created: fmt(a.createdAt),
          })),
        ),
      )
      .catch(() => {})

  const createAdmin = async x => {
    try {
      await createAdminApi(x)
      await loadAdmins()
      log(`Created admin account ${x.email.trim().toLowerCase()}`)
      return ''
    } catch (e) {
      return (e.errors && Object.values(e.errors)[0]) || e.message
    }
  }

  const toggleAdmin = async a => {
    try {
      await toggleAdminApi(a.id, a.active === false)
      await loadAdmins()
      log(`Changed status of admin ${a.email}`)
    } catch (e) {
      notify(e.message)
    }
  }

  const updateAdmin = async (a, x) => {
    try {
      await updateAdminApi(a.id, x)
      await loadAdmins()
      log(`Updated admin account ${a.email}`)
      return ''
    } catch (e) {
      return (e.errors && Object.values(e.errors)[0]) || e.message
    }
  }

  const removeAdmin = async a => {
    try {
      await deleteAdminApi(a.id)
      await loadAdmins()
      log(`Deleted admin account ${a.email}`)
      return ''
    } catch (e) {
      return e.message
    }
  }

  const saveSettings = s => {
    setSettings(s)
    log('Updated site settings')
    notify('Settings saved')
  }

  const updateAccount = async ({name, phone, current, next}) => {
    try {
      const p = await updateProfileApi(name, phone)
      if (next) await updatePasswordApi(current, next)

      const u = {...user, name: p.name, phone: p.phone || ''}

      localStorage.setItem('user', JSON.stringify(u))
      setUser(u)

      log(
        next
          ? 'Updated own profile and password'
          : 'Updated own profile',
        name,
      )

      notify('Profile updated')
      return ''
    } catch (e) {
      return (e.errors && Object.values(e.errors)[0]) || e.message
    }
  }

  // Re-check the saved session with the backend.
  useEffect(() => {
    if (!user) return

    if (!getToken()) {
      logout()
      return
    }

    getMeApi()
      .then(m => {
        const backendRoles = Array.isArray(m.roles) ? m.roles : []

        const u = {
          id: m.id,
          email: m.email,
          role: getPrimaryRole(backendRoles),
          roles: backendRoles,
          name: m.name,
          phone: m.phone || '',
          businessName: m.businessName || '',
          businessType: m.businessType || '',
          permissions: m.permissions || [],
        }

        localStorage.setItem('user', JSON.stringify(u))

        setUser(x =>
          x && x.email === u.email ? {...x, ...u} : x,
        )
      })
      .catch(e => {
        if (e.status === 401 || e.status === 403) {
          logout()
        }
      })
  }, [])

  const loadBuyers = () =>
    getBuyersApi()
      .then(l =>
        setBuyers(
          (Array.isArray(l) ? l : []).map(b => {
            const roleList = Array.isArray(b.roles)
              ? b.roles.map(r => String(r).toUpperCase())
              : (b.roles ? [String(b.roles).toUpperCase()] : [])
            const isMerchant = roleList.includes('MERCHANT') || Boolean(b.businessName)
            return {
              id: b.id,
              email: b.email,
              name: b.name,
              phone: b.phone || '',
              biz: b.businessName || '',
              city: b.city || '',
              roles: roleList,
              role: isMerchant ? 'MERCHANT' : 'CUSTOMER',
              date: fmt(b.createdAt),
            }
          }),
        ),
      )
      .catch(e => {
        if (e.status === 401) logout()
      })

  const loadRegs = () =>
    getAdminRegistrationsApi()
      .then(l =>
        setApiRegs(
          l.map(r => ({
            id: r.id,
            no: r.registrationNo,
            applicant: r.applicantName,
            phone: r.phone || '',
            email: r.email,
            type: 'Competition',
            name: r.competitionName,
            regDate: fmt(r.registeredAt),
            date: fmt(r.registeredAt),
            amount: Number(r.amount) || 0,
            status: toUiStatus(r.status),
          })),
        ),
      )
      .catch(e => {
        if (e.status === 401) logout()
      })

  useEffect(() => {
    if (!user || user.role === 'buyer') return

    const isAdmin = user.role === 'admin' || user.role === 'super'
    const permissions = user.permissions || []
    if (isAdmin || permissions.includes('customers.view')) loadBuyers()
    if (isAdmin || permissions.includes('registrations.view')) loadRegs()

    if (user.role === 'super') {
      loadAdmins()
    }

    const t = setInterval(() => {
      if (isAdmin || permissions.includes('customers.view')) loadBuyers()
      if (isAdmin || permissions.includes('registrations.view')) loadRegs()
    }, 15000)
    return () => clearInterval(t)
  }, [user && user.email, user && user.role])

  const saveProfile = p => {
    setProfile(p)

    if (p.name) {
      const u = {...user, name: p.name}

      localStorage.setItem('user', JSON.stringify(u))
      setUser(u)
    }

    notify('Profile saved')
  }

  return (
    <Ctx.Provider
      value={{
        user,
        login,
        logout,
        cart,
        addToCart,
        setQty,
        removeItem,
        clearCart,
        wishlist,
        toggleWish,
        toast,
        notify,
        orders,
        addOrder,
        cancelOrder,
        setOrderStatus,
        updateOrder,
        regs,
        buyers,
        addReg,
        profile,
        saveProfile,
        setRegStatus,
        removeProduct,
        setStock,
        admins,
        createAdmin,
        toggleAdmin,
        updateAdmin,
        removeAdmin,
        updateAccount,
        settings,
        saveSettings,
        audit,
        reviews,
        addReview,
        setReviewStatus,
        wallet,
        payFromWallet,
        topupWallet,
        requestTopup,
        setTopupStatus,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}

export const home = u =>
  u.role === 'super'
    ? '/super-admin'
    : u.role === 'admin'
      ? '/admin'
      : u.role === 'employee'
        ? '/employee'
      : '/'
