const steps = [
  'Order placed',
  'Dispatched',
  'Out for delivery',
  'Delivered',
]
const idx = {
  PLACED: 0,
  PENDING: 0,
  CONFIRMED: 0,
  PROCESSING: 0,
  SHIPPED: 1,
  OUT_FOR_DELIVERY: 2,
  DELIVERED: 3,
}

export const Track = ({status}) => {
  if (status === 'AWAITING_PAYMENT')
    return (
      <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
        Awaiting payment — complete your payment to confirm and dispatch this order.
      </p>
    )
  if (status === 'CANCELLED')
    return <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">This order was cancelled.</p>
  if (status === 'RETURNED')
    return <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">This order was returned.</p>
  if (status === 'RETURN_REQUESTED')
    return <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">A return request is in progress.</p>
  const cur = idx[status] ?? 0
  return (
    <div className="mt-4 flex">
      {steps.map((s, i) => (
        <div key={s} className="relative flex-1 text-center text-[11px] sm:text-xs">
          {i < steps.length - 1 && (
            <div
              className={`absolute left-1/2 top-3.5 h-0.5 w-full ${i < cur ? 'bg-accent' : 'bg-gray-200'}`}
            />
          )}
          <div
            className={`relative z-10 mx-auto flex h-7 w-7 items-center justify-center rounded-full text-white ${i <= cur ? 'bg-accent' : 'bg-gray-300'}`}
          >
            {i <= cur ? '✓' : i + 1}
          </div>
          <div className={`mt-1 ${i <= cur ? 'font-medium' : 'text-gray-400'}`}>{s}</div>
        </div>
      ))}
    </div>
  )
}