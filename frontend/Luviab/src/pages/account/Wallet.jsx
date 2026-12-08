import { Badge, Btn, Card } from '../../components/ui'
import { rules } from '../../validate'
import { useEffect, useState } from 'react'
import { useAuth } from '../../auth'

import {
  getWalletApi,
  getWalletTransactionsApi,
  createWalletTopupOrderApi,
  verifyWalletTopupApi,
} from '../../services/walletService'

const PAGE_SIZE = 10

function loadRazorpayScript() {
  return new Promise(resolve => {
    if (window.Razorpay) {
      resolve(true)
      return
    }

    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)

    document.body.appendChild(script)
  })
}

export function Wallet() {
  const { reloadUser } = useAuth()
  const [wallet, setWallet] = useState(null)
  const [transactions, setTransactions] = useState([])

  const [amt, setAmt] = useState('')
  const [showTopupBox, setShowTopupBox] = useState(false)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)

  const [page, setPage] = useState(1)
  const [filterType, setFilterType] = useState('ALL')

  const rs = n =>
    '₹' +
    Number(n || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })

  const amountError =
    amt === '' ? '' : rules.num(amt, 100, 100000, 'Amount')

  const ready =
    amt !== '' &&
    !amountError &&
    Number(amt) >= 100 &&
    Number(amt) <= 100000 &&
    !busy

  const loadWallet = async () => {
    try {
      const [walletResult, transactionResult] = await Promise.all([
        getWalletApi(),
        getWalletTransactionsApi(),
      ])

      setWallet(walletResult)
      setTransactions(
        Array.isArray(transactionResult) ? transactionResult : []
      )
    } catch (err) {
      setError(err?.message || 'Unable to load wallet details.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadWallet()
  }, [])

  const startPayment = async () => {
    if (!ready) return

    setBusy(true)
    setError('')
    setMessage('')
    setDone(null)

    try {
      const scriptLoaded = await loadRazorpayScript()

      if (!scriptLoaded) {
        throw new Error('Payment gateway could not be loaded. Please try again.')
      }

      const amount = Number(amt)
      const idempotencyKey = crypto.randomUUID()

      const order = await createWalletTopupOrderApi(amount, idempotencyKey)

      if (!order?.orderId || !order?.keyId) {
        throw new Error('Unable to initiate payment.')
      }

      const options = {
        key: order.keyId,
        amount: order.amountInPaise,
        currency: order.currency || 'INR',
        name: 'LuviaB',
        description: 'Wallet top-up',
        order_id: order.orderId,

        handler: async response => {
          try {
            setMessage('Confirming payment...')

            const result = await verifyWalletTopupApi(response)

            if (result?.status !== 'PAID') {
              throw new Error('Payment verification is pending.')
            }

            if (reloadUser) {
              await reloadUser()
            }

            await loadWallet()

            setDone({
              amount,
              paymentId: response.razorpay_payment_id,
            })

            setAmt('')
            setPage(1)
            setMessage('')
          } catch (err) {
            setError(
              err?.message ||
                'Payment verification failed. If money was deducted, it will credit shortly.'
            )
            setMessage('')
          } finally {
            setBusy(false)
          }
        },

        modal: {
          ondismiss: () => {
            setBusy(false)
            setMessage('')
          },
        },

        theme: {
          color: '#2a1245',
        },
      }

      const razorpay = new window.Razorpay(options)

      razorpay.on('payment.failed', response => {
        setError(
          response?.error?.description || 'Payment was unsuccessful. Please try again.'
        )
        setBusy(false)
        setMessage('')
      })

      razorpay.open()
    } catch (err) {
      setError(err?.message || 'Unable to start payment.')
      setBusy(false)
      setMessage('')
    }
  }

  const formatDate = value => {
    if (!value) return '-'
    return new Date(value).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }

  const transactionType = transaction =>
    String(transaction.transactionType || '').replaceAll('_', ' ')

  const isDebit = transaction =>
    ['PURCHASE'].includes(transaction.transactionType)

  const filteredTransactions = transactions.filter(t => {
    if (filterType === 'ALL') return true
    if (filterType === 'CREDIT') return !isDebit(t)
    if (filterType === 'DEBIT') return isDebit(t)
    return true
  })

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / PAGE_SIZE))
  const paginatedTransactions = filteredTransactions.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  )

  if (loading) {
    return (
      <div className="max-w-4xl py-6">
        <h1 className="text-xl font-bold text-gray-900 mb-4">LuviaB Wallet</h1>
        <Card className="p-8 text-center text-sm text-gray-500">
          Loading wallet balance...
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-4xl py-2 space-y-6">
      {/* Page Title */}
      <div className="border-b border-gray-200 pb-3">
        <h1 className="text-xl font-bold text-gray-900">LuviaB Wallet</h1>
        <p className="text-xs text-gray-500 mt-0.5">
          Your wallet balance can be used for purchases on all orders.
        </p>
      </div>

      {/* Standard E-commerce Balance Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Total Available Balance
            </span>
            <div className="mt-1 text-3xl font-extrabold text-gray-900">
              {rs(wallet?.balance)}
            </div>

            {wallet?.accountType === 'MERCHANT' && (
              <div className="mt-2 flex gap-4 text-xs text-gray-500">
                <span>Reserved: <b className="text-gray-800">{rs(wallet?.reservedBalance)}</b></span>
                <span>Spendable: <b className="text-gray-800">{rs(wallet?.spendableBalance)}</b></span>
              </div>
            )}
          </div>

          {!showTopupBox && !done && (
            <Btn
              onClick={() => {
                setShowTopupBox(true)
                setError('')
              }}
              className="px-5 py-2.5 text-sm font-semibold"
            >
              + Top-up Wallet
            </Btn>
          )}
        </div>

        {/* Inline Add Money Drawer / Box with Cross (✕) to Close */}
        {showTopupBox && (
          <div className="mt-5 border-t border-gray-100 pt-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-gray-800">Add Money to Wallet</span>
              <button
                type="button"
                onClick={() => {
                  setShowTopupBox(false)
                  setAmt('')
                  setError('')
                  setMessage('')
                }}
                className="flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                title="Close"
              >
                ✕
              </button>
            </div>

            <div className="max-w-md space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Enter Amount
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-sm font-bold text-gray-400">₹</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    placeholder="Enter amount (min ₹100)"
                    value={amt}
                    onChange={e => {
                      setAmt(e.target.value)
                      setError('')
                    }}
                    className="w-full rounded-lg border border-gray-300 py-1.5 pl-7 pr-3 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                {amountError && <p className="mt-1 text-xs text-red-600">{amountError}</p>}
              </div>

              {/* Quick Select Chips */}
              <div className="flex flex-wrap gap-2">
                {[500, 1000, 2000, 5000].map(n => (
                  <button
                    type="button"
                    key={n}
                    onClick={() => {
                      setAmt(String(n))
                      setError('')
                    }}
                    className={`rounded-lg border px-3 py-1 text-xs font-medium transition ${
                      amt === String(n)
                        ? 'border-primary bg-pink-50 text-primary font-semibold'
                        : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    + ₹{n.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>

              {message && <p className="text-xs text-gray-600 animate-pulse">{message}</p>}
              {error && <p className="text-xs text-red-600 bg-red-50 p-2 rounded-lg">{error}</p>}

              <div className="flex items-center gap-2 pt-1">
                <Btn
                  disabled={!ready}
                  onClick={startPayment}
                  className="px-6 py-2 text-sm font-semibold"
                >
                  {busy ? 'Processing...' : `Add ${amt ? `₹${Number(amt).toLocaleString('en-IN')}` : 'Money'}`}
                </Btn>
                <button
                  type="button"
                  onClick={() => {
                    setShowTopupBox(false)
                    setAmt('')
                    setError('')
                  }}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Success Card with Cross (✕) to Close */}
        {done && (
          <div className="mt-5 border-t border-gray-100 pt-5">
            <div className="flex items-start justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-700">
                  ✓
                </div>
                <div>
                  <div className="text-sm font-bold text-gray-900">
                    {rs(done.amount)} added to your wallet
                  </div>
                  <div className="text-xs text-gray-600 mt-0.5">
                    Updated wallet balance: <b>{rs(wallet?.balance)}</b>
                  </div>
                  {done.paymentId && (
                    <div className="text-[11px] font-mono text-gray-500 mt-0.5">
                      Ref: {done.paymentId}
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDone(null)}
                className="text-sm font-bold text-gray-400 hover:text-gray-700 p-1"
                title="Dismiss"
              >
                ✕
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Transaction History */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-gray-900">Transaction History</h2>
            <span className="text-xs text-gray-500">
              {filteredTransactions.length} transaction(s)
            </span>
          </div>

          {/* Filter Tabs */}
          <div className="flex rounded-lg border border-gray-200 bg-gray-50 p-1 text-xs">
            {[
              ['ALL', 'All'],
              ['CREDIT', 'Added (+)'],
              ['DEBIT', 'Spent (-)'],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setFilterType(val)
                  setPage(1)
                }}
                className={`rounded-md px-3 py-1 font-medium transition ${
                  filterType === val
                    ? 'bg-white text-gray-900 shadow-xs font-semibold'
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="py-10 text-center text-xs text-gray-500">
            No transactions found.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[550px] text-left text-xs">
                <thead>
                  <tr className="border-b text-gray-500">
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Details</th>
                    <th className="py-2.5 px-3">Reference / Order ID</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {paginatedTransactions.map(transaction => {
                    const debit = isDebit(transaction)

                    return (
                      <tr key={transaction.id} className="hover:bg-gray-50/70 transition">
                        <td className="py-3 px-3 whitespace-nowrap text-gray-600">
                          {formatDate(transaction.createdAt)}
                        </td>

                        <td className="py-3 px-3">
                          <span className="font-medium text-gray-900 capitalize">
                            {transactionType(transaction).toLowerCase()}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <span className="font-mono text-gray-600">
                            {transaction.referenceId || '-'}
                          </span>
                        </td>

                        <td
                          className={`py-3 px-3 text-right font-semibold whitespace-nowrap ${
                            debit ? 'text-red-600' : 'text-emerald-700'
                          }`}
                        >
                          {debit ? '-' : '+'}
                          {rs(transaction.amount)}
                        </td>

                        <td className="py-3 px-3 text-center">
                          <Badge s="PAID" />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3 text-xs">
                <span className="text-gray-500">
                  Showing {(page - 1) * PAGE_SIZE + 1} -{' '}
                  {Math.min(page * PAGE_SIZE, filteredTransactions.length)} of{' '}
                  {filteredTransactions.length}
                </span>

                <div className="flex items-center gap-1.5">
                  <Btn
                    variant="outline"
                    disabled={page === 1}
                    onClick={() => setPage(current => current - 1)}
                    className="py-1 px-2.5 text-xs"
                  >
                    Previous
                  </Btn>
                  <span className="px-2 text-gray-600">
                    {page} / {totalPages}
                  </span>
                  <Btn
                    variant="outline"
                    disabled={page >= totalPages}
                    onClick={() => setPage(current => current + 1)}
                    className="py-1 px-2.5 text-xs"
                  >
                    Next
                  </Btn>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
