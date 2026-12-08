export const col = {
  Delivered: 'green',
  Approved: 'green',
  Processing: 'amber',
  Pending: 'amber',
  Shipped: 'blue',
  Packed: 'blue',
  Returned: 'red',
  Cancelled: 'red',
  Rejected: 'red',
  Registered: 'green',
  'In stock': 'green',
  'Out of stock': 'red',
  'Low stock': 'amber',
  Active: 'green',
  Disabled: 'red',
  Confirmed: 'green',
}

export const bc = {
  green: 'bg-green-100 text-green-700',
  amber: 'bg-amber-100 text-amber-700',
  blue: 'bg-blue-100 text-blue-700',
  red: 'bg-red-100 text-red-700',
}

export const Badge = ({s}) => (
  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${bc[col[s] || 'amber']}`}>
    {s}
  </span>
)