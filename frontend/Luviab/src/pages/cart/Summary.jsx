
import { aed } from '../../utils/format'

export const Summary = ({
  sub = 0,
  vat,
  total,
  gst,
  productSavings = 0,
}) => {
  const subtotal = Number(sub) || 0
  const savings = Number(productSavings) || 0
  const payable = Number(total ?? subtotal) || 0

  return (
    <div className="space-y-3 text-sm">
      <div className="flex justify-between">
        <span className="text-gray-600">
          Items subtotal
        </span>
        <span className="font-medium">
          {aed(subtotal)}
        </span>
      </div>

      {savings > 0 && (
        <div className="flex justify-between text-green-700">
          <span>Product savings</span>
          <span className="font-medium">
            -{aed(savings)}
          </span>
        </div>
      )}

      <div className="flex justify-between border-t pt-3 text-base font-semibold">
        <span>Cart total</span>
        <span>{aed(payable)}</span>
      </div>

      <p className="text-xs text-gray-500">
        Delivery charges, eligible coupons, wallet
        contribution and final tax breakdown are
        calculated during checkout.
      </p>
    </div>
  )
}
