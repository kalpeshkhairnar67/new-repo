export const Stars = ({n}) => (
  <span className="text-amber-500 text-xs">
    {'★'.repeat(Math.round(n))}
    {'☆'.repeat(5 - Math.round(n))} <span className="text-gray-500">{n}</span>
  </span>
)
