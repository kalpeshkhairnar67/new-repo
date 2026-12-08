
import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { resolveUploadUrl } from '../../api'
import { Btn, Card } from '../../components/ui'
import { CartWrap } from './CartWrap'
import { useAuth } from '../../auth'
import { useLines } from './useLines'
import { aed } from '../../utils/format'
import { InvoiceModal } from '../../components/Invoice'
import {
  getAddresses,
  createAddress,
} from '../../services/addressService'
import {
  previewCheckoutApi,
  placeOrderApi,
  createOrderRazorpayPaymentApi,
  verifyOrderRazorpayPaymentApi,
} from '../../services/orderService'
import { OrderRazorpayCheckout } from '../payment/OrderRazorpayCheckout'
import {
  createWalletTopupOrderApi,
  verifyWalletTopupApi,
  getWalletApi,
} from '../../services/walletService'
import { openRazorpayCheckout } from '../../utils/razorpayCheckout'

const emptyAddress = {
  fullName: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  landmark: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  addressType: 'HOME',
  defaultAddress: false,
}

function AddressForm({ onSave, onCancel, saving }) {
  const [form, setForm] = useState(emptyAddress)
  const [error, setError] = useState('')

  const change = key => event => {
    setForm(old => ({
      ...old,
      [key]: event.target.value,
    }))
  }

  const submit = async event => {
    event.preventDefault()
    setError('')

    if (
      !form.fullName.trim() ||
      !form.phone.trim() ||
      !form.addressLine1.trim() ||
      !form.city.trim() ||
      !form.postalCode.trim() ||
      !form.country.trim()
    ) {
      setError('Please complete all required address fields.')
      return
    }

    try {
      await onSave(form)
    } catch (err) {
      setError(err.message || 'Unable to save address.')
    }
  }

  const inputClass =
    'w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-primary'

  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          ['fullName', 'Full name *'],
          ['phone', 'Mobile number *'],
          ['addressLine1', 'Address line 1 *'],
          ['addressLine2', 'Address line 2'],
          ['landmark', 'Landmark'],
          ['city', 'City *'],
          ['state', 'State'],
          ['postalCode', 'Postal code *'],
          ['country', 'Country *'],
        ].map(([key, label]) => (
          <label key={key} className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">
              {label}
            </span>
            <input
              value={form[key]}
              onChange={change(key)}
              className={inputClass}
              required={label.includes('*')}
            />
          </label>
        ))}

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-gray-700">
            Address type
          </span>
          <select
            value={form.addressType}
            onChange={change('addressType')}
            className={inputClass}
          >
            <option value="HOME">Home</option>
            <option value="WORK">Work</option>
            <option value="OTHER">Other</option>
          </select>
        </label>
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={form.defaultAddress}
          onChange={event =>
            setForm(old => ({
              ...old,
              defaultAddress: event.target.checked,
            }))
          }
        />
        Set as default address
      </label>

      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}

      <div className="flex flex-wrap gap-2">
        <Btn type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save and select address'}
        </Btn>
        <Btn
          type="button"
          variant="s"
          onClick={onCancel}
        >
          Cancel
        </Btn>
      </div>
    </form>
  )
}

const addressText = address =>
  [
    address.addressLine1,
    address.addressLine2,
    address.landmark,
    address.city,
    address.state,
    address.postalCode,
    address.country,
  ]
    .filter(Boolean)
    .join(', ')

function PriceRow({ label, value, strong = false }) {
  return (
    <div className="flex justify-between gap-3 py-1.5 text-sm">
      <span className={strong ? 'font-semibold text-gray-900' : 'text-gray-600'}>
        {label}
      </span>
      <span className={strong ? 'font-semibold text-gray-900' : 'text-gray-700'}>
        {aed(Number(value || 0))}
      </span>
    </div>
  )
}

export function Checkout() {
  const location = useLocation()
  const buyNowItem = location.state?.buyNowItem || null
  const { user, refreshCart, syncCart } = useAuth()
  const isMerchant = Boolean(user?.roles?.includes('MERCHANT'))
  const {
    lines,
    blocked,
    loading: cartLoading,
  } = useLines(buyNowItem ? [buyNowItem] : null)
  const codUnavailableProducts = lines.filter(
    line => !line.missing && line.codAvailable === false,
  )
  const codAvailable = codUnavailableProducts.length === 0

  const [addresses, setAddresses] = useState([])
  const [selectedAddressId, setSelectedAddressId] = useState('')
  const [showAddressForm, setShowAddressForm] = useState(false)
  const [addressLoading, setAddressLoading] = useState(true)
  const [addressSaving, setAddressSaving] = useState(false)
  const [hasSavedAddresses, setHasSavedAddresses] = useState(false)
  const [autoAdvanced, setAutoAdvanced] = useState(false)
  const [autoAdvanceDone, setAutoAdvanceDone] = useState(false)

  const [step, setStep] = useState(0)
  const [paymentMethod, setPaymentMethod] = useState('RAZORPAY')
  const [useWallet, setUseWallet] = useState(false)
  const [walletAmount, setWalletAmount] = useState('0')
  const [walletError, setWalletError] = useState('')
  const [couponCode, setCouponCode] = useState('')
  const [showTaxDetails, setShowTaxDetails] = useState(false)
  const [customerNote, setCustomerNote] = useState('')

  const [pricing, setPricing] = useState(null)
  const [order, setOrder] = useState(null)
  const [completedOrder, setCompletedOrder] = useState(null)
  const [showInvoice, setShowInvoice] = useState(false)

  const [busy, setBusy] = useState(false)
  const [couponBusy, setCouponBusy] = useState(false)
  const [placingOrder, setPlacingOrder] = useState(false)
  const [error, setError] = useState('')

  const orderTotal = Number(pricing?.totalAmount || 0) + Number(pricing?.walletAmountUsed || 0)
  const walletBalanceNum = Number(pricing?.walletBalance || 0)

  // Wallet has enough funds to cover the full order total
  const walletHasEnoughBalance = walletBalanceNum >= orderTotal && orderTotal > 0

  // When wallet is checked and covers 100% of order
  const isFullyCoveredByWallet = useWallet && (
    Number(pricing?.remainingAmount ?? (Number(pricing?.totalAmount || 0) - Number(pricing?.walletAmountUsed || 0))) <= 0
  )

  const remainingToPay = useWallet
    ? Math.max(0, Number(pricing?.remainingAmount ?? (Number(pricing?.totalAmount || 0) - Number(pricing?.walletAmountUsed || 0))))
    : Number(pricing?.totalAmount || 0)
  const [topupBusy, setTopupBusy] = useState(false)
  const [topupAmount, setTopupAmount] = useState('')
  const [topupError, setTopupError] = useState('')
  const [showTopupModal, setShowTopupModal] = useState(false)
  const [couponMessage, setCouponMessage] = useState('')
  const [couponError, setCouponError] = useState('')

  useEffect(() => {
    if (!codAvailable && paymentMethod === 'COD') {
      setPaymentMethod('RAZORPAY')
    }
  }, [codAvailable, paymentMethod])

  useEffect(() => {
    let active = true

    getAddresses()
      .then(data => {
        if (!active) return

        const list = Array.isArray(data)
          ? data.filter(address => address.active !== false)
          : []

        setAddresses(list)
        setHasSavedAddresses(list.length > 0)

        const defaultAddress = list.find(
          address => address.defaultAddress === true,
        )

        if (defaultAddress) {
          setSelectedAddressId(String(defaultAddress.id))
        } else if (list.length > 0) {
          setSelectedAddressId(String(list[0].id))
        } else {
          setShowAddressForm(true)
        }
      })
      .catch(err => {
        if (active) {
          setError(err.message || 'Unable to load saved addresses.')
        }
      })
      .finally(() => {
        if (active) setAddressLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const selectedAddress = addresses.find(
    address => String(address.id) === String(selectedAddressId),
  )

  const saveNewAddress = async form => {
    setAddressSaving(true)
    setError('')

    try {
      const saved = await createAddress(form)
      const updated = await getAddresses()
      const list = Array.isArray(updated) ? updated : []

      setAddresses(list)

      const selected =
        list.find(address => String(address.id) === String(saved.id)) ||
        saved

      setSelectedAddressId(String(selected.id))
      setShowAddressForm(false)
    } finally {
      setAddressSaving(false)
    }
  }

  const buildRequest = (
    currentPricing = pricing,
    {
      addressId: addressIdOverride = selectedAddressId,
      walletAmount: walletOverride = walletAmount,
      couponCode: couponOverride = couponCode,
      paymentMethod: methodOverride = paymentMethod,
    } = {},
  ) => {
    const walletValue = Number(walletOverride || 0)
    const total = Number(currentPricing?.totalAmount || 0)

    const requestedMethod =
      methodOverride === 'COD' && !codAvailable
        ? 'RAZORPAY'
        : methodOverride
    const effectiveMethod =
      total > 0 && walletValue >= total
        ? 'WALLET'
        : requestedMethod === 'WALLET'
          ? 'RAZORPAY'
          : requestedMethod

    return {
      addressId: Number(addressIdOverride),
      paymentMethod: effectiveMethod,
      couponCode: couponOverride.trim() || null,
      walletAmountToUse: walletValue,
      customerNote: customerNote.trim() || null,
      ...(buyNowItem
        ? {
            items: (lines.length ? lines : [buyNowItem]).map(line => ({
              productId: Number(line.id),
              variantId: line.variantId
                ? Number(line.variantId)
                : buyNowItem.variantId
                  ? Number(buyNowItem.variantId)
                  : null,
              quantity: Number(line.q || buyNowItem.q || 1),
            })),
          }
        : {}),
    }
  }

  const refreshPricing = async overrides => {
    const addrId = overrides?.addressId ?? selectedAddressId
    if (!addrId) {
      setError('Please select a delivery address.')
      return null
    }

    setBusy(true)
    setError('')
    setCouponMessage('')
    setCouponError('')
    const requestedCoupon = overrides?.couponCode ?? couponCode

    try {
      if (!buyNowItem) {
        await syncCart()
      }
      let request = buildRequest(pricing, overrides)
      let result = await previewCheckoutApi(request)

      const requestedWallet = Number(
        overrides?.walletAmount ?? walletAmount ?? 0,
      )
      const walletCoversTotal =
        Number(result.totalAmount || 0) > 0 &&
        requestedWallet >= Number(result.totalAmount || 0)

      if (walletCoversTotal && request.paymentMethod !== 'WALLET') {
        request = { ...request, paymentMethod: 'WALLET' }
        result = await previewCheckoutApi(request)
      }

      setPricing(result)
      setCouponMessage(
        requestedCoupon.trim()
          ? `Coupon ${result.couponCode || requestedCoupon} checked.`
          : '',
      )

      return result
    } catch (err) {
      const message = err.message || 'Unable to calculate checkout pricing.'
      if (String(requestedCoupon || '').trim()) {
        setCouponError(
          /already used/i.test(message)
            ? 'You have already used this coupon.'
            : message,
        )
      } else {
        setError(message)
      }
      return null
    } finally {
      setBusy(false)
    }
  }

  const continueToPayment = async () => {
    if (!selectedAddress) {
      setError('Please select or add a delivery address.')
      return
    }

    const result = await refreshPricing()

    if (result) {
      setStep(1)
    }
  }

  useEffect(() => {
    if (
      addressLoading ||
      cartLoading ||
      blocked ||
      !hasSavedAddresses ||
      !selectedAddressId ||
      autoAdvanced ||
      step !== 0
    ) {
      return
    }
    setAutoAdvanced(true)
    refreshPricing({ addressId: selectedAddressId })
      .then(result => {
        if (result) setStep(1)
      })
      .finally(() => {
        setAutoAdvanceDone(true)
      })
  }, [addressLoading, cartLoading, blocked, hasSavedAddresses, selectedAddressId, autoAdvanced, step])

  const toggleWalletUsage = async checked => {
    setWalletError('')
    setError('')
    const available = Math.floor(Number(pricing?.walletBalance || 0))
    if (checked) {
      if (available <= 0) {
        setUseWallet(false)
        setWalletAmount('0')
        return
      }
      const totalBeforeWallet =
        Number(pricing?.totalAmount || 0) + Number(pricing?.walletAmountUsed || 0)
      const amountToApply = Math.max(0, Math.min(available, Math.ceil(totalBeforeWallet)))
      const isFullWallet = amountToApply >= totalBeforeWallet && totalBeforeWallet > 0
      const effectiveMethod = isFullWallet
        ? 'WALLET'
        : (paymentMethod === 'WALLET' || paymentMethod === 'COD' ? 'RAZORPAY' : paymentMethod)

      setUseWallet(true)
      setWalletAmount(String(amountToApply))
      setPaymentMethod(effectiveMethod)
      await refreshPricing({
        walletAmount: amountToApply,
        paymentMethod: effectiveMethod,
      })
    } else {
      const fallbackMethod = paymentMethod === 'WALLET' ? 'RAZORPAY' : paymentMethod
      setUseWallet(false)
      setWalletAmount('0')
      setPaymentMethod(fallbackMethod)
      await refreshPricing({
        walletAmount: 0,
        paymentMethod: fallbackMethod,
      })
    }
  }

  const selectPaymentOption = async mode => {
    if (mode === 'COD' && useWallet && !isFullyCoveredByWallet) {
      return
    }
    setWalletError('')
    setError('')
    setPaymentMethod(mode)
    const walletVal = useWallet ? Number(walletAmount || 0) : 0
    await refreshPricing({
      walletAmount: walletVal,
      paymentMethod: mode,
    })
  }

  const handleWalletTopup = async () => {
    const amt = Number(topupAmount)
    if (!amt || amt <= 0) {
      setTopupError('Enter a valid amount to add.')
      return
    }
    setTopupBusy(true)
    setTopupError('')

    try {
      const idempotencyKey = crypto.randomUUID()
      const order = await createWalletTopupOrderApi(amt, idempotencyKey)

      if (!order?.orderId || !order?.keyId) {
        throw new Error('Unable to initiate wallet payment.')
      }

      const response = await openRazorpayCheckout({
        key: order.keyId,
        orderId: order.orderId,
        amount: amt,
        name: 'LuviaB',
        description: 'Wallet top-up',
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
      })

      // 1. Verify topup with backend
      await verifyWalletTopupApi({
        razorpay_order_id: response?.razorpay_order_id || order.orderId,
        razorpay_payment_id: response?.razorpay_payment_id || 'verified',
        razorpay_signature: response?.razorpay_signature || '',
      })

      // 2. Fetch latest wallet balance directly from backend
      const updatedWallet = await getWalletApi().catch(() => null)
      const newBalance = Number(updatedWallet?.spendableBalance ?? updatedWallet?.balance ?? 0)

      setShowTopupModal(false)
      setTopupAmount('')

      // 3. Immediately refresh checkout pricing with updated balance & apply wallet
      const totalBeforeWallet =
        Number(pricing?.totalAmount || 0) + Number(pricing?.walletAmountUsed || 0)
      const amountToApply = Math.max(0, Math.min(newBalance, Math.ceil(totalBeforeWallet)))
      const effectiveMethod =
        amountToApply >= totalBeforeWallet && totalBeforeWallet > 0
          ? 'WALLET'
          : paymentMethod === 'WALLET'
            ? 'RAZORPAY'
            : paymentMethod

      setUseWallet(amountToApply > 0)
      setWalletAmount(String(amountToApply))
      setPaymentMethod(effectiveMethod)

      await refreshPricing({
        walletAmount: amountToApply,
        paymentMethod: effectiveMethod,
      })
    } catch (err) {
      setTopupError(err.message || 'Failed to complete wallet top-up.')
    } finally {
      setTopupBusy(false)
    }
  }

  const placeOrder = async () => {
    if (!selectedAddress) {
      setError('Please select a delivery address.')
      setStep(0)
      return
    }

    setPlacingOrder(true)
    setError('')

    try {
      await syncCart()
      let request = buildRequest()
      let latestPricing = await previewCheckoutApi(request)

      const walletValue = Number(walletAmount || 0)
      const total = Number(latestPricing.totalAmount || 0)

      if (walletValue >= total && total > 0) {
        request = { ...request, paymentMethod: 'WALLET' }
        latestPricing = await previewCheckoutApi(request)
      }

      setPricing(latestPricing)

      const created = await placeOrderApi(request)

      if (!created?.orderNumber) {
        throw new Error(
          'The backend did not return an order number.',
        )
      }

      if (created.paymentMethod === 'RAZORPAY') {
        // Automatically open Razorpay modal directly without intermediate screen
        try {
          const paymentOrder = await createOrderRazorpayPaymentApi(created.orderNumber)
          const paymentResponse = await openRazorpayCheckout({
            key: paymentOrder.key_id,
            orderId: paymentOrder.razorpay_order_id,
            amount: paymentOrder.amount / 100,
            name: 'LuviaB',
            description: `Order ${created.orderNumber}`,
            prefill: {
              name: selectedAddress?.fullName || user?.name || '',
              email: user?.email || '',
              contact: selectedAddress?.phone || user?.phone || '',
            },
          })

          const verified = await verifyOrderRazorpayPaymentApi(created.orderNumber, paymentResponse)
          await paymentVerified(verified)
        } catch (payErr) {
          // If modal dismissed or failed, keep order available so customer can retry
          setOrder(created)
          setError(payErr.message || 'Payment was not completed. You can retry below.')
        }
      } else {
        setCompletedOrder(created)
        try {
          await refreshCart()
        } catch (refreshError) {
          setError(
            `Order placed, but the cart could not be refreshed: ${refreshError.message}`,
          )
        }
      }
    } catch (err) {
      setError(err.message || 'Unable to place your order.')
    } finally {
      setPlacingOrder(false)
    }
  }

  const paymentVerified = async verifiedOrder => {
    setCompletedOrder(verifiedOrder)
    setOrder(null)
    try {
      await refreshCart()
    } catch (refreshError) {
      setError(
        `Payment confirmed, but the cart could not be refreshed: ${refreshError.message}`,
      )
    }
  }

  if (!user) return <Navigate to="/login" />

  if (cartLoading || addressLoading || (hasSavedAddresses && !blocked && !autoAdvanceDone && step === 0)) {
    return (
      <CartWrap>
        <p className="py-10 text-center text-gray-500">
          Preparing checkout...
        </p>
      </CartWrap>
    )
  }

  if (completedOrder) {
    return (
      <CartWrap>
        <Card className="mx-auto max-w-3xl p-5 sm:p-8">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-3xl text-green-700">
            &#10003;
          </div>

          <h1 className="text-center text-2xl font-semibold text-gray-900">
            Order placed successfully
          </h1>

          <div className="mt-5 grid gap-5 md:grid-cols-[1fr_auto]">
            <section className="rounded-xl bg-gray-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                Order number
              </p>
              <p className="mt-1 font-semibold text-gray-900">
                {completedOrder.orderNumber}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-gray-500">Order status</p>
                  <p className="font-medium">{completedOrder.orderStatus}</p>
                </div>
                <div>
                  <p className="text-gray-500">Payment status</p>
                  <p className="font-medium">{completedOrder.paymentStatus}</p>
                </div>
                <div>
                  <p className="text-gray-500">Payment method</p>
                  <p className="font-medium">{completedOrder.paymentMethod}</p>
                </div>
                <div>
                  <p className="text-gray-500">Total</p>
                  <p className="font-semibold">
                    {aed(Number(completedOrder.totalAmount || 0))}
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-xl border p-4 text-sm">
              <h2 className="font-semibold text-gray-900">Delivering to</h2>
              <p className="mt-2 font-medium">
                {completedOrder.shippingName || user.name}
              </p>
              <p className="text-gray-600">
                {[
                  completedOrder.shippingAddressLine1,
                  completedOrder.shippingAddressLine2,
                  completedOrder.shippingLandmark,
                  completedOrder.shippingCity,
                  completedOrder.shippingState,
                  completedOrder.shippingPostalCode,
                  completedOrder.shippingCountry,
                ]
                  .filter(Boolean)
                  .join(', ')}
              </p>
              {completedOrder.shippingPhone && (
                <p className="mt-1 text-gray-600">
                  {completedOrder.shippingPhone}
                </p>
              )}
            </section>
          </div>

          <section className="mt-5">
            <h2 className="mb-2 font-semibold text-gray-900">Items ordered</h2>
            <div className="divide-y rounded-xl border">
              {(completedOrder.items || []).map(item => (
                <div
                  key={item.id || `${item.productId}-${item.variantId}`}
                  className="flex items-start justify-between gap-4 p-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-gray-900">
                      {item.productName}
                    </p>
                    <p className="text-gray-500">
                      {[item.variantName, item.sizeLabel]
                        .filter(Boolean)
                        .join(' · ') || 'Standard'}
                      {' · '}Qty {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 font-medium">
                    {aed(Number(item.lineTotal || 0))}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {error && (
            <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Btn
              type="button"
              variant="outline"
              onClick={() => setShowInvoice(true)}
            >
              Download invoice
            </Btn>
            <Btn to={`/account/orders?order=${encodeURIComponent(completedOrder.orderNumber)}`}>
              View order details
            </Btn>
            <Btn variant="s" to="/products">
              Continue shopping
            </Btn>
          </div>
        </Card>
        {showInvoice && (
          <InvoiceModal
            order={completedOrder}
            onClose={() => setShowInvoice(false)}
          />
        )}
      </CartWrap>
    )
  }

  if (!lines.length || blocked) {
    return <Navigate to="/cart" />
  }

  if (order) {
    return (
      <CartWrap>
        <h1 className="mb-5 text-3xl font-bold">
          Complete your payment
        </h1>

        <Card className="mx-auto max-w-xl p-5">
          <p className="mb-4 text-sm text-gray-600">
            Your order has been created. Complete Razorpay payment
            within 15 minutes to keep the stock reservation active.
          </p>

          <OrderRazorpayCheckout
            orderNumber={order.orderNumber}
            amount={order.razorpayAmount}
            customer={{
              name: user.name,
              email: user.email,
              phone: selectedAddress?.phone,
            }}
            onVerified={paymentVerified}
          />
        </Card>
      </CartWrap>
    )
  }

  return (
    <CartWrap>
      <h1 className="mb-5 text-3xl font-bold">
        Checkout
      </h1>

      {isMerchant && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/20 bg-pink-50 p-4 text-sm">
          <div>
            <p className="font-semibold text-gray-900">
              {user.gstin ? 'GST invoice enabled' : 'Need a GST invoice?'}
            </p>
            <p className="mt-1 text-gray-600">
              {user.gstin
                ? `Your GSTIN ${user.gstin} will be included on this order's invoice.`
                : 'Add your GSTIN in your profile to receive a GST invoice with HSN codes. This is optional.'}
            </p>
          </div>
          <Btn variant="outline" to="/account">
            {user.gstin ? 'Edit GSTIN' : 'Add GSTIN'}
          </Btn>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-[1fr_360px]">
        <Card className="p-5">
          {step === 0 ? (
            <div>
              <h2 className="mb-3 font-semibold">
                {hasSavedAddresses ? 'Delivery address' : '1. Delivery address'}
              </h2>

              {addressLoading ? (
                <p className="py-5 text-sm text-gray-500">
                  Loading saved addresses...
                </p>
              ) : (
                <>
                  {addresses.map(address => (
                    <label
                      key={address.id}
                      className={`mb-3 block cursor-pointer rounded-xl border p-4 ${String(selectedAddressId) === String(address.id)
                        ? 'border-primary bg-pink-50'
                        : 'border-gray-200'
                        }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="deliveryAddress"
                          checked={
                            String(selectedAddressId) === String(address.id)
                          }
                          onChange={() =>
                            setSelectedAddressId(String(address.id))
                          }
                          className="mt-1 accent-pink-600"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <strong>{address.fullName}</strong>

                            <span className="rounded-full bg-gray-100 px-2 py-1 text-xs">
                              {address.addressType}
                            </span>

                            {address.defaultAddress && (
                              <span className="rounded-full bg-green-50 px-2 py-1 text-xs text-green-700">
                                Default
                              </span>
                            )}
                          </div>

                          <p className="mt-1 text-sm text-gray-600">
                            {addressText(address)}
                          </p>

                          <p className="mt-1 text-sm text-gray-500">
                            {address.phone}
                          </p>
                        </div>
                      </div>
                    </label>
                  ))}

                  {!showAddressForm && (
                    <button
                      type="button"
                      onClick={() => setShowAddressForm(true)}
                      className="w-full rounded-xl border border-dashed border-primary/50 p-4 text-left text-sm font-medium text-primary hover:bg-pink-50"
                    >
                      + Add a new delivery address
                    </button>
                  )}

                  {showAddressForm && (
                    <div className="mt-4 rounded-xl border border-gray-200 p-4">
                      <h3 className="font-semibold">
                        Add delivery address
                      </h3>

                      <AddressForm
                        onSave={saveNewAddress}
                        onCancel={() => setShowAddressForm(false)}
                        saving={addressSaving}
                      />
                    </div>
                  )}

                  {error && (
                    <p className="mt-3 text-sm text-red-600">
                      {error}
                    </p>
                  )}

                  <Btn
                    type="button"
                    onClick={continueToPayment}
                    disabled={
                      busy ||
                      addressLoading ||
                      !selectedAddress
                    }
                    className="mt-5 w-full py-3"
                  >
                    {busy ? 'Calculating...' : 'Continue to payment'}
                  </Btn>
                </>
              )}
            </div>
          ) : (
            <div>
              <h2 className="mb-3 font-semibold">
                {hasSavedAddresses ? 'Payment' : '2. Payment'}
              </h2>

              <div className="mb-4 rounded-xl border border-gray-100 bg-gray-50/70 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-700">Delivering to</span>
                  <button
                    type="button"
                    className="font-semibold text-primary hover:underline"
                    onClick={() => setStep(0)}
                  >
                    Change
                  </button>
                </div>
                <div className="mt-1 font-bold text-gray-900">{selectedAddress?.fullName}</div>
                <div className="text-gray-600">{selectedAddress && addressText(selectedAddress)}</div>
                <div className="text-gray-500">{selectedAddress?.phone}</div>
              </div>

              {/* Coupon Section */}
              <div className="mb-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-2xs">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-900">
                    Apply Coupon
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={couponCode}
                      onChange={event => {
                        setCouponCode(event.target.value)
                        setCouponMessage('')
                        setCouponError('')
                      }}
                      placeholder="Enter coupon code"
                      className="min-w-0 flex-1 rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:border-primary focus:outline-hidden"
                    />
                    <Btn
                      type="button"
                      variant="s"
                      disabled={busy}
                      onClick={refreshPricing}
                    >
                      Apply
                    </Btn>
                    {(couponCode || pricing?.couponCode) && (
                      <Btn
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={() => {
                          setCouponCode('')
                          setCouponMessage('')
                          refreshPricing({ couponCode: '' })
                        }}
                      >
                        Remove
                      </Btn>
                    )}
                  </div>
                  {couponMessage && (
                    <p className="mt-2 text-xs text-green-700 font-medium">
                      {couponMessage}
                    </p>
                  )}
                  {couponError && (
                    <div
                      role="alert"
                      className="mt-2.5 flex items-start justify-between gap-3 rounded-xl bg-red-50 px-3.5 py-2 text-xs text-red-700"
                    >
                      <span>{couponError}</span>
                      <button
                        type="button"
                        aria-label="Dismiss coupon message"
                        className="shrink-0 font-bold leading-4"
                        onClick={() => setCouponError('')}
                      >
                        ×
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Wallet Option: Apply / Remove Wallet Balance */}
              {user && (
                <div
                  className={`mb-6 rounded-2xl border p-4 transition ${useWallet
                    ? 'border-primary bg-pink-50/40 ring-1 ring-primary'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                >
                  <label
                    className={`flex items-start gap-3 ${Number(pricing?.walletBalance || 0) > 0
                      ? 'cursor-pointer'
                      : 'cursor-not-allowed opacity-80'
                      }`}
                  >
                    <input
                      type="checkbox"
                      checked={useWallet}
                      disabled={Number(pricing?.walletBalance || 0) <= 0}
                      onChange={e => toggleWalletUsage(e.target.checked)}
                      className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary accent-primary"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-gray-900">
                          Use LuviaB Wallet
                        </span>
                        <span className="text-sm font-bold text-gray-900">
                          Balance: {aed(Number(pricing?.walletBalance || 0))}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-gray-500 leading-relaxed">
                        {Number(pricing?.walletBalance || 0) <= 0
                          ? 'Zero balance in wallet. Add money to use wallet.'
                          : useWallet
                            ? isFullyCoveredByWallet
                              ? 'Fully paid using your wallet balance'
                              : `${aed(Number(pricing?.walletAmountUsed || 0))} applied from wallet. Remaining ${aed(remainingToPay)} to be paid via selected method.`
                            : `Apply up to ${aed(Math.min(walletBalanceNum, orderTotal))} from your balance`}
                      </p>
                    </div>
                  </label>

                  {/* Inline Add Money to Wallet Trigger: only show if user DOES NOT have enough balance to cover the order */}
                  {!walletHasEnoughBalance && !isFullyCoveredByWallet && (
                    <div className="mt-3.5 border-t border-gray-100 pt-3 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-gray-600">
                        {Number(pricing?.walletBalance || 0) <= 0
                          ? 'Top up wallet instantly to pay from balance'
                          : 'Need more balance to pay fully?'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const needed = Math.max(
                            0,
                            Math.ceil(orderTotal - walletBalanceNum),
                          )
                          setTopupAmount(needed > 0 ? String(needed) : '500')
                          setTopupError('')
                          setShowTopupModal(true)
                        }}
                        className="rounded-xl border border-primary/40 bg-white px-3.5 py-1.5 text-xs font-bold text-primary transition hover:bg-pink-50"
                      >
                        + Add money to wallet
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Payment Methods: only show when there is a remaining balance to pay */}
              {!isFullyCoveredByWallet && (
                <div className="mb-6 space-y-3.5">
                  <h3 className="text-sm font-semibold text-gray-900">
                    {useWallet
                      ? `Select payment method for remaining ${aed(remainingToPay)}`
                      : 'Select payment method'}
                  </h3>

                  <div className="space-y-3">
                    {/* Option 1: Pay Online via Razorpay */}
                    <label
                      className={`flex items-start gap-3 rounded-2xl border p-4 transition cursor-pointer ${paymentMethod === 'RAZORPAY'
                        ? 'border-primary bg-pink-50/40 ring-1 ring-primary'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                        }`}
                    >
                      <input
                        type="radio"
                        name="checkoutPaymentMethod"
                        checked={paymentMethod === 'RAZORPAY'}
                        onChange={() => selectPaymentOption('RAZORPAY')}
                        className="mt-1 accent-primary"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-gray-900">Pay Online</span>
                          <span className="text-xs font-semibold text-gray-500">
                            Cards, UPI, Netbanking & Wallets
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-gray-500">
                          Instant, secure online checkout via Razorpay
                        </p>
                      </div>
                    </label>

                    {/* Option 2: COD */}
                    <label
                      className={`flex items-start gap-3 rounded-2xl border p-4 transition ${codAvailable && !(useWallet && !isFullyCoveredByWallet)
                        ? 'cursor-pointer'
                        : 'cursor-not-allowed opacity-60'
                        } ${paymentMethod === 'COD'
                          ? 'border-primary bg-pink-50/40 ring-1 ring-primary'
                          : 'border-gray-200 bg-white hover:border-gray-300'
                        }`}
                    >
                      <input
                        type="radio"
                        name="checkoutPaymentMethod"
                        checked={paymentMethod === 'COD'}
                        disabled={!codAvailable || (useWallet && !isFullyCoveredByWallet)}
                        onChange={() => selectPaymentOption('COD')}
                        className="mt-1 accent-primary"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-gray-900">Cash on delivery (COD)</span>
                          {!codAvailable ? (
                            <span className="text-xs text-amber-700">Unavailable for some items</span>
                          ) : (
                            useWallet && !isFullyCoveredByWallet && (
                              <span className="text-xs text-amber-700">Unavailable with Wallet</span>
                            )
                          )}
                        </div>
                        <p className="mt-1 text-xs text-gray-500">
                          Pay cash when your order arrives at your doorstep
                        </p>
                      </div>
                    </label>
                  </div>
                </div>
              )}

              {error && (
                <p role="alert" className="mb-3 text-sm text-red-600">
                  {error}
                </p>
              )}

              <div className="flex gap-3">
                <Btn
                  type="button"
                  variant="s"
                  onClick={() => setStep(0)}
                >
                  Back
                </Btn>

                <Btn
                  type="button"
                  disabled={placingOrder || busy || !pricing}
                  onClick={placeOrder}
                  className="flex-1"
                >
                  {placingOrder ? 'Placing order...' : 'Place order'}
                </Btn>
              </div>
            </div>
          )}
        </Card>

        {/* Right Sidebar: Order Summary & Clean Price Breakdown */}
        <div className="space-y-4">
          <Card className="p-4 shadow-sm">
            <h2 className="mb-3 text-base font-bold text-gray-900 border-b pb-2">
              Order Summary ({lines.reduce((s, l) => s + (l.q || 1), 0)} items)
            </h2>

            <ul className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {lines.map((line, index) => (
                <li
                  key={`${line.id}-${line.variantId || line.size}-${index}`}
                  className="flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {line.img && (
                      <img
                        src={resolveUploadUrl(line.img)}
                        alt={line.name || 'Product'}
                        className="h-9 w-9 shrink-0 rounded-lg border border-gray-100 object-cover"
                      />
                    )}
                    <span className="truncate text-gray-600">
                      {line.name} {line.size && line.size !== 'Standard' ? `(${line.size})` : ''} × {line.q}
                    </span>
                  </div>
                  <strong className="shrink-0 text-gray-900">
                    {aed(Number(line.price || 0) * Number(line.q || 0))}
                  </strong>
                </li>
              ))}
            </ul>

            {pricing && (
              <div className="mt-4 border-t pt-3 space-y-1.5 text-xs">
                <PriceRow label="MRP Total" value={pricing.mrpTotal} />
                {Number(pricing.productDiscountAmount || 0) > 0 && (
                  <PriceRow
                    label="Product Discount"
                    value={-Number(pricing.productDiscountAmount || 0)}
                  />
                )}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-gray-600">
                    <span>Subtotal</span>
                    {(Number(pricing.cgstAmount || 0) > 0 ||
                      Number(pricing.sgstAmount || 0) > 0 ||
                      Number(pricing.igstAmount || 0) > 0) && (
                        <button
                          type="button"
                          onClick={() => setShowTaxDetails(prev => !prev)}
                          aria-expanded={showTaxDetails}
                          aria-label="Toggle GST breakdown"
                          title="View GST breakdown"
                          className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-gray-300 text-[10px] font-bold text-gray-500 transition hover:border-primary hover:text-primary"
                        >
                          i
                        </button>
                      )}
                  </div>
                  <span className="font-medium text-gray-900">
                    {aed(Number(pricing.subtotal || 0))}
                  </span>
                </div>

                {showTaxDetails &&
                  (Number(pricing.cgstAmount || 0) > 0 ||
                    Number(pricing.sgstAmount || 0) > 0 ||
                    Number(pricing.igstAmount || 0) > 0) && (
                    <div className="my-1.5 border-y border-dashed border-gray-200 py-1.5 space-y-1 text-[11px] text-gray-500">
                      <div className="font-medium text-gray-600">
                        {pricing.taxInclusive === false ? 'Tax Breakdown' : 'Includes GST (inclusive in prices)'}
                      </div>
                      {Number(pricing.cgstAmount || 0) > 0 && (
                        <div className="flex justify-between">
                          <span>CGST</span>
                          <span>{aed(Number(pricing.cgstAmount))}</span>
                        </div>
                      )}
                      {Number(pricing.sgstAmount || 0) > 0 && (
                        <div className="flex justify-between">
                          <span>SGST</span>
                          <span>{aed(Number(pricing.sgstAmount))}</span>
                        </div>
                      )}
                      {Number(pricing.igstAmount || 0) > 0 && (
                        <div className="flex justify-between">
                          <span>IGST</span>
                          <span>{aed(Number(pricing.igstAmount))}</span>
                        </div>
                      )}
                    </div>
                  )}

                {Number(pricing.couponDiscountAmount || 0) > 0 && (
                  <PriceRow
                    label={`Coupon (${pricing.couponCode || 'Applied'})`}
                    value={-Number(pricing.couponDiscountAmount)}
                  />
                )}

                <PriceRow
                  label="Delivery Charge"
                  value={pricing.shippingCharge}
                />

                {/* Wallet Deduction - Only shown if wallet is actually used */}
                {Number(pricing.walletAmountUsed || 0) > 0 && (
                  <PriceRow
                    label="Wallet Applied"
                    value={-Number(pricing.walletAmountUsed)}
                  />
                )}

                {/* Final Total Amount to Pay */}
                <div className="mt-2 border-t pt-2">
                  <PriceRow
                    label={Number(pricing.walletAmountUsed || 0) > 0 ? 'Payable Amount' : 'Order Total'}
                    value={pricing.remainingAmount ?? pricing.totalAmount}
                    strong
                  />
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* In-page Wallet Top-up Modal */}
      {showTopupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b">
              <h3 className="text-base font-bold text-gray-900">Add money to wallet</h3>
              <button
                type="button"
                onClick={() => setShowTopupModal(false)}
                className="text-gray-400 hover:text-gray-600 text-lg leading-none"
              >
                ×
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Amount to add (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={topupAmount}
                  onChange={e => {
                    setTopupAmount(e.target.value)
                    setTopupError('')
                  }}
                  placeholder="500"
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>

              {/* Fast presets */}
              <div className="flex gap-2">
                {[200, 500, 1000].map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setTopupAmount(String(val))
                      setTopupError('')
                    }}
                    className="flex-1 rounded-lg border border-gray-200 bg-gray-50 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                  >
                    +₹{val}
                  </button>
                ))}
              </div>

              {topupError && (
                <p className="text-xs text-red-600">{topupError}</p>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={topupBusy}
                  onClick={() => setShowTopupModal(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <Btn
                  type="button"
                  disabled={topupBusy}
                  onClick={handleWalletTopup}
                  className="px-5 py-2 text-xs font-bold"
                >
                  {topupBusy ? 'Opening gateway...' : 'Pay & Add to Wallet'}
                </Btn>
              </div>
            </div>
          </div>
        </div>
      )}
    </CartWrap>
  )
}
