
import { Btn, Card, Img } from '../../components/ui'
import { CartWrap } from './CartWrap'
import { Link } from 'react-router-dom'
import { Summary } from './Summary'
import { aed } from '../../utils/format'
import { useAuth } from '../../auth'
import { useLines } from './useLines'

export function Cart() {
  const {
    user,
    isMerchant,
    setQty,
    removeItem,
  } = useAuth()

  const {
    lines,
    subtotal,
    productSavings,
    total,
    blocked,
    loading,
    error,
  } = useLines()

  const merchant =
    isMerchant || user?.roles?.includes('MERCHANT')

  if (loading) {
    return (
      <CartWrap>
        <Card className="p-10 text-center">
          <p className="text-gray-500">
            Loading your cart...
          </p>
        </Card>
      </CartWrap>
    )
  }

  if (error) {
    return (
      <CartWrap>
        <Card className="p-8 text-center">
          <h1 className="text-xl font-semibold">
            Unable to load cart
          </h1>
          <p className="mt-2 text-sm text-red-600">
            {error}
          </p>
          <Btn
            type="button"
            className="mt-5"
            onClick={() => window.location.reload()}
          >
            Try Again
          </Btn>
        </Card>
      </CartWrap>
    )
  }

  if (!lines.length) {
    return (
      <CartWrap>
        <Card className="p-10 text-center">
          <h1 className="text-2xl font-semibold">
            Your cart is empty
          </h1>

          <p className="mt-2 text-gray-500">
            Add products to start your order.
          </p>

          <Btn to="/products" className="mt-5">
            Shop Now
          </Btn>
        </Card>
      </CartWrap>
    )
  }

  return (
    <CartWrap>
      <h1 className="mb-5 text-3xl font-bold">
        Your Cart
      </h1>

      <div className="grid gap-6 md:grid-cols-[1fr_300px]">

        {/* Cart Items */}
        <div className="space-y-3">
          {lines.map(line => {

            if (line.missing) {
              return (
                <Card
                  key={`${line.id}-${line.size}`}
                  className="p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-red-600">
                        Product unavailable
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        {line.issue}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        removeItem(line.id, line.size)
                      }
                      className="text-sm text-red-600"
                    >
                      Remove
                    </button>
                  </div>
                </Card>
              )
            }

            const min = merchant
              ? line.merchantMinLimit
              : line.customerMinLimit

            const max = merchant
              ? (line.merchantMaxLimit ?? line.stock)
              : Math.min(
                  line.customerMaxLimit,
                  line.stock,
                )

            return (
              <Card
                key={`${line.id}-${line.size}`}
                className="flex flex-wrap items-center gap-4 p-3"
              >
                <Img
                  src={line.img}
                  alt={line.name}
                  className="h-20 w-20 shrink-0"
                />

                <div className="min-w-[140px] flex-1">

                  <Link
                    to={`/products/${line.id}`}
                    className="font-medium"
                  >
                    {line.name}
                  </Link>

                  {line.size && (
                    <div className="mt-1 text-xs text-gray-500">
                      Variant: {line.size}
                    </div>
                  )}

                  {line.issue && (
                    <div className="mt-1 text-xs font-semibold text-red-600">
                      {line.issue}
                    </div>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="font-semibold">
                      {aed(line.price)}
                    </span>

                    {line.old && line.old > line.price && (
                      <span className="text-xs text-gray-400 line-through">
                        {aed(line.old)}
                      </span>
                    )}
                  </div>

                  {line.unitSavings > 0 && (
                    <p className="mt-1 text-xs font-medium text-green-700">
                      You save {aed(line.unitSavings)} per item
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      removeItem(line.id, line.size)
                    }
                    className="mt-2 text-xs text-red-600"
                  >
                    Remove
                  </button>
                </div>

                {/* Quantity */}
                <div className="flex flex-col items-center">
                  <div className="flex items-center rounded-lg border bg-white shadow-sm">

                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      className="px-3 py-1.5 text-base font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-40"
                      disabled={line.q <= min}
                      onClick={() =>
                        setQty(
                          line.id,
                          line.size,
                          Math.max(min, line.q - 1),
                        )
                      }
                    >
                      -
                    </button>

                    <span className="w-10 text-center text-sm font-bold">
                      {line.q}
                    </span>

                    <button
                      type="button"
                      aria-label="Increase quantity"
                      className="px-3 py-1.5 text-base font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-40"
                      disabled={line.q >= max}
                      onClick={() =>
                        setQty(
                          line.id,
                          line.size,
                          line.q < min ? min : Math.min(max, line.q + 1),
                        )
                      }
                    >
                      +
                    </button>

                  </div>

                  <span className="mt-1 text-[11px] text-gray-400">
                    Min {min} · Max {max}
                  </span>
                </div>

                {/* Line Total */}
                <div className="w-24 text-right">
                  <p className="font-semibold">
                    {aed(line.lineSubtotal)}
                  </p>

                  {line.savings > 0 && (
                    <p className="mt-1 text-xs text-green-700">
                      Save {aed(line.savings)}
                    </p>
                  )}
                </div>

              </Card>
            )
          })}
        </div>

        {/* Summary */}
        <Card className="h-fit p-4">
          <h2 className="mb-3 text-lg font-semibold">
            Order Summary
          </h2>

          <Summary
            sub={subtotal}
            productSavings={productSavings}
            total={total}
          />

          {blocked ? (
            <>
              <Btn
                type="button"
                disabled
                className="mt-4 w-full py-3 opacity-50"
              >
                Proceed to checkout
              </Btn>

              <p className="mt-2 text-xs text-red-600">
                Please fix unavailable products,
                stock or quantity issues before continuing.
              </p>
            </>
          ) : (
            <Btn
              to="/checkout"
              className="mt-4 w-full py-3"
            >
              Proceed to checkout
            </Btn>
          )}

          <Link
            to="/products"
            className="mt-4 block text-center text-sm text-gray-500 hover:text-gray-900"
          >
            Continue Shopping
          </Link>
        </Card>

      </div>
    </CartWrap>
  )
}
